export type HistoryTextValues = Readonly<Record<string, string | number>>;

export function renderHistoryText(template: string, values: HistoryTextValues): string {
  return template.replace(/\{([a-zA-Z]+)\}/g, (token, key: string) =>
    values[key] === undefined ? token : String(values[key]));
}
