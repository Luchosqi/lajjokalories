import Diary from "./diary";
export const dynamic = "force-dynamic";
export default function Page() {
  const today = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Santiago",
  }).format(new Date());
  return <Diary today={today} />;
}
