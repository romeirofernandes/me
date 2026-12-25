const API = location.origin === "https://blog.romeiro.dev" ? "https://y.theromeirofernandes.workers.dev/api/" : "/api/";

export const isEmail = (value) => /^[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i.test(value) && value.length <= 254;

export async function request(path, data, token) {
  const response = await fetch(API + path, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok && !result.failed) throw new Error("Newsletter request failed");
  return result;
}

export const subscribe = async (email) => (await request("subscribe", { email })).status;
export const unsubscribe = async (token) => (await request("unsubscribe", { token })).status;
