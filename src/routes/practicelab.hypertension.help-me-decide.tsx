import { createFileRoute } from "@tanstack/react-router";
import { HelpMeDecide, NavigatorGate } from "@/components/navigator/HelpMeDecide";
import { navigatorFor } from "@/lib/navigators";

// Hypertension "Help me decide" pathway navigator (DRAFT). Hypertension is live, but the navigator is held
// back by its own release switch (HYPERTENSION_NAVIGATOR_RELEASE in src/lib/navigators.ts): educator view only.
const navigator = navigatorFor("hypertension")!;
export const Route = createFileRoute("/practicelab/hypertension/help-me-decide")({
  head: () => ({ meta: [{ title: "Help me decide – Hypertension – Flexylen PracticeLab" }, { name: "description", content: "The NICE hypertension pathway one decision at a time." }, { name: "robots", content: "noindex" }] }),
  component: () => <NavigatorGate navigator={navigator}><HelpMeDecide navigator={navigator} /></NavigatorGate>,
});
