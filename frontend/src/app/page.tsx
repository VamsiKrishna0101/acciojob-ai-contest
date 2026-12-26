import { AppFrame } from "@/components/AppFrame";
import { Chat } from "@/components/Chat";

export default function HomePage() {
  return (
    <AppFrame ownTopBar>
      <Chat />
    </AppFrame>
  );
}
