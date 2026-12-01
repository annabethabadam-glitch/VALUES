import {
  PanelsTopLeft,
  Shapes,
  Type,
  LayoutTemplate,
  BookOpen,
  Layers3,
} from "lucide-react";
const icons = {
  panels: PanelsTopLeft,
  shapes: Shapes,
  type: Type,
  layout: LayoutTemplate,
  book: BookOpen,
  layers: Layers3,
};
export function CategoryIcon({
  name,
  size = 28,
}: {
  name: string;
  size?: number;
}) {
  const Icon = icons[name as keyof typeof icons] ?? Shapes;
  return <Icon size={size} strokeWidth={1.25} />;
}
