/** The date as printed on every strip, such as "1 January 2027". */
export const formatPrintDate = (date: Date, timeZone?: string): string =>
  new Intl.DateTimeFormat("en-GB", {
    dateStyle: "long",
    ...(timeZone === undefined ? {} : { timeZone }),
  }).format(date);
