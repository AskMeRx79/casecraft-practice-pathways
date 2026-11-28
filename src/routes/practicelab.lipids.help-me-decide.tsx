import { createFileRoute } from "@tanstack/react-router";
import { HelpMeDecide, NavigatorGate } from "@/components/navigator/HelpMeDecide";
import { navigatorFor } from "@/lib/navigators";

// Lipids "Help me decide" pathway navigator. Visible only while the Lipids topic is visible AND the navigator
// is released or the viewer is in the educator view (LIPIDS_NAVIGATOR_RELEASE in src/lib/navigators.ts).
const navigator = navigatorFor("lipids")!;
export const Route = createFileRoute("/practicelab/lipids/help-me-decide")({
  head: () => ({ meta: [{ title: "Help me decide – Lipids – Flexylen PracticeLab" }, { name: "description", content: "The lipid pathway one decision at a time." }, { name: "robots", content: "noindex" }] }),
  component: () => <NavigatorGate navigator={navigator}><HelpMeDecide navigator={navigator} /></NavigatorGate>,
});
