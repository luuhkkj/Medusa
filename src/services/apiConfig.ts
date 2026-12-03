import Constants from "expo-constants";

export function getApiBaseUrl(): string | undefined {
  const configuredUrl = process.env.EXPO_PUBLIC_API_URL;

  if (!configuredUrl) return undefined;

  const url = new URL(configuredUrl);

  if (url.protocol !== "https:" && (!__DEV__ || url.protocol !== "http:")) {
    return undefined;
  }

  if (__DEV__) {
    const hostUri = Constants.expoConfig?.hostUri;

    if (hostUri && ["localhost", "127.0.0.1", "10.0.2.2"].includes(url.hostname)) {
      const expoHost = new URL(`http://${hostUri}`).hostname;
      url.hostname = expoHost;
    }
  }

  return url.toString().replace(/\/$/, "");
}
