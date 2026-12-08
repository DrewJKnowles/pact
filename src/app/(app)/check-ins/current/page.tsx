import { redirect } from "next/navigation";
import { appClock } from "@/lib/clock";

export default function CurrentWeekPage() {
  redirect(`/check-ins/${appClock().week}`);
}
