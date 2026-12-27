export function parseQuery(search: string): Readonly<Record<string, string>> {
  const values: Record<string, string> = Object.create(null);
  for (const pair of search.split("&")) {
    if (!pair) continue;
    const split = pair.indexOf("=");
    const key = split < 0 ? pair : pair.slice(0, split);
    const value = split < 0 ? "" : pair.slice(split + 1);
    values[decodeURIComponent(key.replace(/\+/g, " "))] = decodeURIComponent(value.replace(/\+/g, " "));
  }
  return values;
}
