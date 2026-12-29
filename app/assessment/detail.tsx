import { createAssessment, getAssessmentList } from "@/app/api/assessment";
import { getPurchaseList } from "@/app/api/purchase";
import { getQuestionList } from "@/app/api/question";
import LegacyAnswers from "@/components/question/LegacyAnswers";
import QuestionForm from "@/components/question/QuestionForm";
import { useToast } from "@/components/Toast/toast-provider";
import { useAuth } from "@/hooks/useAuth";
import {
  buildAnswerJson,
  findProblems,
  fromLegacy,
  isDeclined,
  isEntry,
  isLegacy,
  toAnswer,
  toFormState,
} from "@/lib/assessment-answers";
import { cn } from "@/lib/utils";
import type { Answers, ApiQuestion, QuestionSpec } from "@/type/question";
import { router, useLocalSearchParams } from "expo-router";
import {
  Activity,
  BookOpenCheck,
  ChevronLeft,
  Dumbbell,
  Footprints,
  HeartPulse,
  Move,
  Ruler,
  Salad,
  Timer,
  type LucideIcon,
} from "lucide-react-native";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";

const BOOKING = "ASSESSMENT_BOOKING";
const PARQ = "ASSESSMENT_PARQ";

const GROUPS: { id: string; label: string; Icon: LucideIcon }[] = [
  { id: PARQ, label: "1. PARQ", Icon: HeartPulse },
  { id: "ASSESSMENT_LIFESTYLE", label: "2. Lifestyle & Health History", Icon: Salad },
  { id: "ASSESSMENT_STATIC_POSTURE_CLINICAL_FOOT", label: "3. Static Posture & Clinical Foot", Icon: Footprints },
  { id: "ASSESSMENT_CORE_FUNCTION_BALANCE", label: "4. Core Function & Balance Ability", Icon: Activity },
  { id: "ASSESSMENT_BODY_COMPOSITION", label: "5. Body Composition", Icon: Ruler },
  { id: "ASSESSMENT_MOVEMENT_TEST", label: "6. Movement Test", Icon: Move },
  { id: "ASSESSMENT_FITNESS_TEST", label: "7. Fitness Test", Icon: Timer },
  { id: "ASSESSMENT_BODY_BUILDING", label: "8. Body Building", Icon: Dumbbell },
  { id: BOOKING, label: "Booking", Icon: BookOpenCheck },
];

type Row = { assessment_id: number; created_at?: string; answer_json: any };

/** accepts "YYYY-MM-DD..." or "DD-MM-YYYY..." */
const toDate = (v?: string | null) => {
  const ymd = v?.match(/^\d{4}-\d{2}-\d{2}/)?.[0];
  if (ymd) return ymd;
  const dmy = v?.match(/^(\d{2})-(\d{2})-(\d{4})/);
  return dmy ? `${dmy[3]}-${dmy[2]}-${dmy[1]}` : "";
};

async function loadRows(profileId: string): Promise<Row[]> {
  const res = await getAssessmentList({ limit: -1, profile_id: profileId });
  // a failed load must not look like "no assessment yet", or saving would start from nothing
  if (!res.success) throw new Error(res.message);
  const rows: Row[] = (res.data as any)?.data ?? [];
  return [...rows].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
}

/** the record's answers as entries, converting old-format records */
function entriesOf(row: Row | undefined, questions: ApiQuestion[]) {
  const json: any[] = Array.isArray(row?.answer_json) ? row.answer_json : [];
  const entries = json.filter(isEntry);
  return entries.length || !isLegacy(json) ? entries : fromLegacy(json, questions);
}

export default function AssessmentDetail() {
  const { auth, loading: loadingAuth } = useAuth();
  const { showToast } = useToast();
  const { memberProfileId, memberName, assessmentId, edit, booking } = useLocalSearchParams<{
    memberProfileId?: string;
    memberName?: string;
    assessmentId?: string;
    edit?: string;
    booking?: string;
  }>();
  const account = auth?.accountDetail;
  const isTrainer = account?.account_role === "Trainer";
  // opened by the booking gate: only the booking questions, all required
  const isBookingForm = booking === "1";
  const profileId = memberProfileId ? String(memberProfileId) : account?.profile_id;

  const [questions, setQuestions] = useState<ApiQuestion[]>([]);
  const [selected, setSelected] = useState<Row>();
  const [rows, setRows] = useState<Row[]>([]);
  const [autofill, setAutofill] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");
  const [editing, setEditing] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [problems, setProblems] = useState<Set<string>>(new Set());
  const [group, setGroup] = useState(isBookingForm ? BOOKING : PARQ);
  const [saving, setSaving] = useState(false);
  const [keyboardHeight, setKeyboardHeight] = useState(0);
  const [attempt, setAttempt] = useState(0);
  const dirty = useRef(new Set<string>());
  const positions = useRef<Record<string, number>>({});
  const scroll = useRef<ScrollView>(null);

  useEffect(() => {
    const ios = Platform.OS === "ios";
    const show = Keyboard.addListener(ios ? "keyboardWillShow" : "keyboardDidShow", (e) =>
      setKeyboardHeight(e.endCoordinates.height),
    );
    const hide = Keyboard.addListener(ios ? "keyboardWillHide" : "keyboardDidHide", () =>
      setKeyboardHeight(0),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  /** form state for a record, with empty auto-fill fields completed */
  const formFor = useCallback(
    (row: Row | undefined, list: ApiQuestion[], auto: Record<string, string> | null) => {
      const state = toFormState(entriesOf(row, list), list);
      if (auto)
        for (const { question: q } of list)
          if (q.autofill && !state[q.code] && auto[q.autofill]) state[q.code] = auto[q.autofill];
      return state;
    },
    [],
  );

  useEffect(() => {
    if (loadingAuth || !profileId) return;
    let cancelled = false;

    (async () => {
      setStatus("loading");
      try {
        const [questionRes, list, purchaseRes] = await Promise.all([
          getQuestionList(),
          loadRows(profileId),
          getPurchaseList({ customer_profile_id: profileId, purchase_status_id: "2" }),
        ]);
        if (cancelled) return;
        if (!questionRes.success || !questionRes.data?.length)
          throw new Error(questionRes.message || "No questions");

        const purchase = purchaseRes.data?.data?.[0];
        const auto = {
          "member.name": (memberProfileId ? memberName : account?.profile_name) ?? "",
          // a trainer has no access to the member's birth date here
          "member.date_of_birth": memberProfileId ? "" : toDate(account?.birth_date),
          "member.package_name": purchase?.package_name ?? "",
          "member.package_expired_date": toDate(purchase?.expired_at),
        };
        const current = assessmentId
          ? list.find((r) => String(r.assessment_id) === String(assessmentId))
          : list[0];
        const startEditing =
          !current || edit === "1" || isBookingForm || (isTrainer && !assessmentId);

        dirty.current = new Set();
        setProblems(new Set());
        setQuestions(questionRes.data);
        setRows(list);
        setSelected(current);
        setAutofill(auto);
        setEditing(startEditing);
        setAnswers(formFor(current, questionRes.data, startEditing ? auto : null));
        setStatus("ready");
      } catch (err) {
        console.error(err);
        if (!cancelled) setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
    };
    // account fields come from `auth`
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingAuth, profileId, assessmentId, edit, isBookingForm, attempt]);

  const onChange = (key: string, value: unknown) => {
    // a key is a question code, or `code.part` for multi-input answers;
    // the longest match wins because codes themselves contain dots
    const exact = questions
      .map((x) => x.question.code)
      .filter((c) => key === c || key.startsWith(`${c}.`))
      .sort((a, b) => b.length - a.length)[0];
    if (exact) {
      dirty.current.add(exact);
      setProblems((prev) => {
        if (!prev.has(exact)) return prev;
        const next = new Set(prev);
        next.delete(exact);
        return next;
      });
    }
    setAnswers((prev) => ({ ...prev, [key]: value }));
  };

  const isDisabled = (q: QuestionSpec) => {
    if (!editing) return true;
    // the member's own booking and lifestyle answers are not the trainer's to change
    if (isTrainer)
      return (
        q.code.startsWith("booking.") ||
        (q.code.startsWith("life.") && !q.code.startsWith("life.adm."))
      );
    return q.filled_by === "trainer";
  };

  const showProblems = (codes: string[], message: string) => {
    setProblems(new Set(codes));
    const first = questions.find((x) => x.question.code === codes[0])!;
    setGroup(first.question_group);
    // wait for the group to lay out before scrolling to it
    setTimeout(() => {
      scroll.current?.scrollTo({ y: Math.max((positions.current[codes[0]] ?? 0) - 16, 0) });
    }, 400);
    showToast({
      message,
      variant: "warning",
      duration: 3500,
    });
  };

  const save = async () => {
    if (!profileId || saving) return;
    // Booking is always required; every other section is optional, but once one is
    // started (anything in it answered during this edit) all its required questions must be filled
    const mandatory = isTrainer ? [] : [BOOKING];
    const started = new Set(
      questions
        .filter((x) => dirty.current.has(x.question.code) && toAnswer(x.question, answers) !== undefined)
        .map((x) => x.question_group),
    );
    const invalid = findProblems(questions, answers).filter((code) => {
      const x = questions.find((y) => y.question.code === code)!;
      const group = x.question_group;
      return (mandatory.includes(group) || started.has(group)) && !isDisabled(x.question);
    });
    if (invalid.length) {
      const declined = invalid.filter((code) =>
        isDeclined(questions.find((y) => y.question.code === code)!.question, answers),
      );
      return declined.length === invalid.length
        ? showProblems(declined, 'Semua pernyataan Member Acknowledgment harus dijawab "Yes"')
        : showProblems(invalid, `${invalid.length} pertanyaan wajib belum dijawab`);
    }
    if (!dirty.current.size) {
      showToast({ message: "No changes to save.", variant: "warning", duration: 2500 });
      return;
    }

    setSaving(true);
    try {
      // editing the newest record: re-read it, so what someone else saved meanwhile is kept
      const editingLatest = selected?.assessment_id === rows[0]?.assessment_id;
      const base = editingLatest ? (await loadRows(profileId))[0] : selected;

      // every save is a new row; earlier ones stay as history
      const res = await createAssessment({
        profile_id: profileId,
        answer_json: buildAnswerJson(
          entriesOf(base, questions),
          questions,
          answers,
          dirty.current,
        ),
      });

      showToast({
        message: res.message,
        variant: res.success ? "success" : "error",
        duration: 2500,
      });
      if (!res.success) return;
      if (isBookingForm) return router.back();

      // show the new record, read back from the server
      const saved = (await loadRows(profileId))[0];
      router.setParams({ assessmentId: String(saved?.assessment_id ?? ""), edit: "" });
      setAttempt((n) => n + 1);
    } catch (err) {
      console.error(err);
      showToast({ message: "Failed to save Mega Assessment Center (MAC).", variant: "error", duration: 2500 });
    } finally {
      setSaving(false);
    }
  };

  const startEditing = () => {
    dirty.current = new Set();
    setAnswers(formFor(selected, questions, autofill));
    setEditing(true);
  };

  const shown = questions.filter((q) => q.question_group === group);
  const tabs = isBookingForm ? GROUPS.filter((g) => g.id === BOOKING) : GROUPS;
  const legacyView =
    !editing && isLegacy(selected?.answer_json) && !selected?.answer_json.some(isEntry);

  return (
    // keyboardHeight is a runtime number, so this view is styled with style only
    <View style={{ flex: 1, backgroundColor: "#f8fafc", paddingBottom: keyboardHeight }}>
      <View className="border-b border-slate-200 bg-white pb-3 pt-14">
        <View className="h-12 flex-row items-center px-3">
          <Pressable
            onPress={() => router.back()}
            accessibilityLabel="Back"
            className="h-10 w-10 items-center justify-center"
          >
            <ChevronLeft size={22} color="#0f172a" />
          </Pressable>
          <Text className="ml-1 flex-1 text-lg font-bold text-slate-900">Mega Assessment Center (MAC)</Text>
          {status === "ready" ? (
            <Pressable
              onPress={editing ? save : startEditing}
              disabled={saving}
              accessibilityRole="button"
              className={cn(
                "h-10 items-center justify-center rounded-xl bg-[#0E8BAA] px-4",
                saving && "opacity-50",
              )}
            >
              <Text className="text-base font-semibold text-white">
                {!editing ? "Edit" : saving ? "Saving..." : "Save"}
              </Text>
            </Pressable>
          ) : null}
        </View>
        {status === "ready" && !legacyView ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingTop: 8 }}
          >
            {tabs.map(({ id, label, Icon }) => {
              const active = id === group;
              return (
                <Pressable
                  key={id}
                  onPress={() => {
                    setGroup(id);
                    scroll.current?.scrollTo({ y: 0, animated: false });
                  }}
                  accessibilityRole="tab"
                  accessibilityState={{ selected: active }}
                  className={cn(
                    // shrink-0: inside the sideways scroll, tabs and labels must never be squeezed
                    "shrink-0 flex-row items-center rounded-lg border px-3 py-2",
                    active ? "border-[#0E8BAA] bg-[#0E8BAA]" : "border-slate-200 bg-white",
                  )}
                >
                  <Icon size={15} color={active ? "#fff" : "#475569"} />
                  <Text
                    // Samsung's font draws semibold wider than measured, so the last word
                    // wrapped onto a hidden second line; keep the label on one line
                    numberOfLines={1}
                    className={cn(
                      "ml-1.5 shrink-0 text-xs font-semibold",
                      active ? "text-white" : "text-slate-600",
                    )}
                  >
                    {label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        ) : null}
      </View>

      {status === "loading" ? (
        <ActivityIndicator className="mt-10" size="large" color="#0E8BAA" />
      ) : status === "error" ? (
        <View className="items-center px-6 pt-10">
          <Text className="text-center text-slate-500">Couldn&apos;t load the Mega Assessment Center (MAC).</Text>
          <Pressable
            onPress={() => setAttempt((n) => n + 1)}
            className="mt-4 rounded-xl bg-[#0E8BAA] px-5 py-3"
          >
            <Text className="font-semibold text-white">Try again</Text>
          </Pressable>
        </View>
      ) : (
        <ScrollView
          ref={scroll}
          className="flex-1"
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ padding: 16, paddingBottom: 80 }}
        >
          {legacyView ? (
            <LegacyAnswers sections={selected!.answer_json} />
          ) : shown.length === 0 ? (
            <Text className="text-slate-500">No questions for this Mega Assessment Center (MAC) yet.</Text>
          ) : (
            <QuestionForm
              key={group}
              questions={shown}
              answers={answers}
              onChange={onChange}
              isDisabled={isDisabled}
              problems={problems}
              onLayoutQuestion={(code, y) => {
                positions.current[code] = y;
              }}
            />
          )}
        </ScrollView>
      )}
    </View>
  );
}
