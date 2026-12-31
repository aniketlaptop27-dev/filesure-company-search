// address.js: keeps the search in the page address, so it can be shared or reloaded.
// Example: ?q=manthan+logistics&state=Telangana

export function readAddress(address) {
  const params = new URLSearchParams(address);
  return {
    text: params.get("q") ?? "",
    state: params.get("state") ?? "",
    status: params.get("status") ?? "",
  };
}

export function makeAddress({ text = "", state = "", status = "" }) {
  const params = new URLSearchParams();
  if (text.trim()) params.set("q", text.trim());
  if (state) params.set("state", state);
  if (status) params.set("status", status);
  const query = params.toString();
  return query ? `?${query}` : "./"; // "./" is the plain address, with no search
}
