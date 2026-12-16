import { permanentRedirect } from "next/navigation";

export default function HistoryPage() {
  permanentRedirect("/records?tab=history");
}
