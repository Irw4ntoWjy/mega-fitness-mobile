import { refreshToken as refreshTokenApi } from "@/app/api/auth";
import { syncAccountDetailFromAuth } from "@/lib/auth-session";
import { clearAuth, getAuth, saveAuth } from "@/lib/auth-storage";
import { parseJwt } from "@/lib/jwt";
import { logger } from "@/lib/logger";
import { ApiResponse } from "@/type/api";

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

export async function tryRefreshToken(): Promise<boolean> {
  if (isRefreshing && refreshPromise) {
    return refreshPromise;
  }

  isRefreshing = true;
  logger.refreshing();

  refreshPromise = (async () => {
    const auth = await getAuth();
    if (!auth?.refreshToken) {
      await clearAuth();
      return false;
    }

    const res = await refreshTokenApi(auth.refreshToken);

    if (!res.success || !res.data) {
      await clearAuth();
      return false;
    }

    const accessToken = res.data.access_token;
    const refreshToken = res.data.refresh_token;

    const accessPayload = parseJwt(accessToken);

    await saveAuth({
      accessToken,
      refreshToken,
      accessPayload,
      refreshPayload: parseJwt(refreshToken),
      accountDetail: auth.accountDetail,
    });
    await syncAccountDetailFromAuth(true);

    logger.authSaved();
    logger.user(parseJwt(accessToken));

    return true;
  })();

  const result = await refreshPromise;
  isRefreshing = false;
  refreshPromise = null;

  if (result) {
    logger.refreshed();
  }

  return result;
}

let staleCodeCheck: Promise<boolean> | null = null;

// BE swaps account_code (US -> MB) after the first package purchase; requests made with a
// token carrying the old code then fail with 404/500. Confirm that's the cause, then get a
// token with the new code (refresh, else sign out so Stack.Protected sends the user to login).
// Resolves true when the request should be retried.
function recoverStaleAccountCode(): Promise<boolean> {
  staleCodeCheck ??= (async () => {
    const auth = await getAuth();
    const code = auth?.accessPayload?.account_code;
    if (!auth?.accessToken || !code) return false;

    // raw fetch, not fetcher: no logging noise, no recursion
    const check = await fetch(
      `${process.env.EXPO_PUBLIC_BACKEND_URL}/account/detail/code`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${auth.accessToken}`,
        },
        body: JSON.stringify({ account_code: code }),
      },
    ).catch(() => null);
    if (check?.status !== 404) return false; // code still valid: a genuine error

    if (
      (await tryRefreshToken()) &&
      (await getAuth())?.accessPayload?.account_code !== code
    ) {
      return true;
    }
    await clearAuth();
    return false;
  })().finally(() => {
    staleCodeCheck = null;
  });
  return staleCodeCheck;
}

export async function fetcher<T>(
  endpoint: string,
  options?: {
    method?: "GET" | "POST" | "PUT" | "DELETE";
    headers?: Record<string, string>;
    body?: any;
    auth?: boolean;
    _retry?: boolean;
  },
): Promise<ApiResponse<T>> {
  try {
    const url = `${process.env.EXPO_PUBLIC_BACKEND_URL}${endpoint}`;

    logger.requestStart();
    logger.url(url);
    logger.method(options?.method ?? "POST");

    if (options?.body) {
      logger.body(options.body);
    }

    let authHeader: Record<string, string> = {};
    let sentToken: string | undefined;
    if (options?.auth) {
      const auth = await getAuth();
      sentToken = auth?.accessToken;
      if (sentToken) {
        authHeader.Authorization = `Bearer ${sentToken}`;
      }
    }

    const response = await fetch(url, {
      method: options?.method || "POST",
      headers: {
        "Content-Type": "application/json",
        ...authHeader,
        ...options?.headers,
      },
      body: options?.body ? JSON.stringify(options.body) : undefined,
    });

    logger.status(response.status, response.ok);

    const contentType = response.headers.get("content-type") ?? "";
    const payload = contentType.includes("application/json")
      ? await response.json()
      : { success: false, message: await response.text(), data: null };

    if (response.status === 401 && options?.auth && !options._retry) {
      const refreshed = await tryRefreshToken();
      if (refreshed) {
        return fetcher<T>(endpoint, { ...options, _retry: true });
      }
      await clearAuth();
    }

    if (
      (response.status === 404 || response.status === 500) &&
      options?.auth &&
      !options._retry &&
      sentToken
    ) {
      // token already replaced by a parallel request's recovery: just retry
      const retry =
        (await getAuth())?.accessToken !== sentToken ||
        (await recoverStaleAccountCode());
      if (retry && (await getAuth())?.accessToken) {
        return fetcher<T>(endpoint, { ...options, _retry: true });
      }
    }

    if (!response.ok) {
      logger.error(payload?.message);
      logger.error(payload?.data);
      return {
        success: false,
        message: payload?.message || "Request failed",
        data: payload?.data ?? null,
        status: response.status,
        error: payload?.error || payload?.message,
      };
    }

    const hasTokens = Boolean(
      payload?.data?.access_token && payload?.data?.refresh_token,
    );
    const hasAccountDetail = Boolean(
      payload?.data?.account_id && payload?.data?.account_code,
    );

    if ((hasTokens || hasAccountDetail) && payload?.data) {
      const storedAuth = await getAuth();

      const accessToken = hasTokens
        ? payload.data.access_token
        : storedAuth?.accessToken;
      const refreshToken = hasTokens
        ? payload.data.refresh_token
        : storedAuth?.refreshToken;

      if (accessToken && refreshToken) {
        const accessPayload = parseJwt(accessToken);

        await saveAuth({
          accessToken,
          refreshToken,
          accessPayload,
          refreshPayload: parseJwt(refreshToken),
          accountDetail: payload.data,
        });
        await syncAccountDetailFromAuth(true);

        logger.authSaved();
        logger.user(accessPayload);
      }
    }

    logger.message(payload?.message);
    const responseData =
      payload &&
      typeof payload === "object" &&
      "data" in payload &&
      (payload as any).data !== undefined
        ? (payload as any).data
        : payload;

    logger.data(responseData);

    return {
      success: payload?.success ?? true,
      message: payload?.message ?? "OK",
      data: responseData as T,
      status: response.status,
    };
  } catch (err: any) {
    logger.networkError(err?.message);
    return {
      success: false,
      message: "Network error",
      data: null,
      status: 0,
      error: err?.message,
    };
  }
}
