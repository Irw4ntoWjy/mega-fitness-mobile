import { Text, View } from "react-native";
import { BlockView, Card } from "./ui";

/** read-only view of an assessment saved before the question API */
export default function LegacyAnswers({ sections }: { sections: any[] }) {
  return sections.map((section, i) => (
    <View key={i}>
      <BlockView block={{ kind: "heading", text: section.subtitle }} />
      <Card>
        {section.data?.map((item: any, j: number) => {
          const { value, desc } = item.value ?? {};
          const answer = typeof value === "boolean" ? (value ? "Yes" : "No") : value;
          return (
            <View key={j} className="border-b border-slate-200 p-3">
              <Text className="text-xs text-slate-500">{item.key?.en}</Text>
              <Text className="mt-1 text-sm text-slate-900">
                {[answer, desc].filter(Boolean).join(" - ") || "-"}
              </Text>
            </View>
          );
        })}
      </Card>
    </View>
  ));
}
