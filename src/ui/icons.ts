import {
  createElement,
  Bell,
  GraduationCap,
  Languages,
  Moon,
  Pencil,
  House,
  BookOpen,
  ChartNoAxesColumn,
  Settings,
  ArrowRight,
  RotateCcw,
  Layers,
  ChevronRight,
  Check,
  Volume2,
  X,
  Search,
  Download,
  Upload,
  Info,
  Smartphone,
  Target,
  ArrowUpRight,
  Clock,
  Headphones,
  Keyboard,
  Bookmark,
} from "lucide";
import { unsafeHTML } from "lit/directives/unsafe-html.js";
const paths = {
  bell: Bell,
  "graduation-cap": GraduationCap,
  languages: Languages,
  moon: Moon,
  pencil: Pencil,
  house: House,
  "book-open": BookOpen,
  "chart-no-axes-column": ChartNoAxesColumn,
  settings: Settings,
  "arrow-right": ArrowRight,
  "rotate-ccw": RotateCcw,
  layers: Layers,
  "chevron-right": ChevronRight,
  check: Check,
  "volume-2": Volume2,
  x: X,
  search: Search,
  download: Download,
  upload: Upload,
  info: Info,
  smartphone: Smartphone,
  target: Target,
  "arrow-up-right": ArrowUpRight,
  clock: Clock,
  headphones: Headphones,
  keyboard: Keyboard,
  bookmark: Bookmark,
};
type Icon = keyof typeof paths;
const cache = new Map<Icon, string>();
export function icon(name: Icon) {
  if (!cache.has(name))
    cache.set(
      name,
      createElement(paths[name], {
        class: "lucide lucide-" + name,
        "aria-hidden": "true",
      }).outerHTML,
    );
  return cache.get(name)!;
}
export const glyph = (name: Icon) => unsafeHTML(icon(name));
