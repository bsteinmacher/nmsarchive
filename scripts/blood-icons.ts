/**
 * Gera blood/ui/icons.blood com os SVGs Lucide em uso no app.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const iconsDir = path.join(root, "node_modules", "lucide-react", "dist", "esm", "icons");
const outFile = path.join(root, "blood", "ui", "icons.blood");

const ICONS: { file: string; fn: string }[] = [
  { file: "alert-triangle.mjs", fn: "icon_alert_triangle" },
  { file: "archive.mjs", fn: "icon_archive" },
  { file: "check.mjs", fn: "icon_check" },
  { file: "chevron-down.mjs", fn: "icon_chevron_down" },
  { file: "chevron-left.mjs", fn: "icon_chevron_left" },
  { file: "chevron-right.mjs", fn: "icon_chevron_right" },
  { file: "chevron-up.mjs", fn: "icon_chevron_up" },
  { file: "circle-check.mjs", fn: "icon_circle_check" },
  { file: "copy.mjs", fn: "icon_copy" },
  { file: "dog.mjs", fn: "icon_dog" },
  { file: "download.mjs", fn: "icon_download" },
  { file: "file-json.mjs", fn: "icon_file_json" },
  { file: "folder-open.mjs", fn: "icon_folder_open" },
  { file: "grip-vertical.mjs", fn: "icon_grip_vertical" },
  { file: "info.mjs", fn: "icon_info" },
  { file: "landmark.mjs", fn: "icon_landmark" },
  { file: "layout-dashboard.mjs", fn: "icon_layout_dashboard" },
  { file: "layout-grid.mjs", fn: "icon_layout_grid" },
  { file: "list.mjs", fn: "icon_list" },
  { file: "loader-circle.mjs", fn: "icon_loader" },
  { file: "moon.mjs", fn: "icon_moon" },
  { file: "octagon-x.mjs", fn: "icon_octagon_x" },
  { file: "orbit.mjs", fn: "icon_orbit" },
  { file: "package.mjs", fn: "icon_package" },
  { file: "panel-left.mjs", fn: "icon_panel_left" },
  { file: "pencil.mjs", fn: "icon_pencil" },
  { file: "refresh-cw.mjs", fn: "icon_refresh_cw" },
  { file: "rocket.mjs", fn: "icon_rocket" },
  { file: "satellite.mjs", fn: "icon_satellite" },
  { file: "save.mjs", fn: "icon_save" },
  { file: "settings.mjs", fn: "icon_settings" },
  { file: "shirt.mjs", fn: "icon_shirt" },
  { file: "sparkles.mjs", fn: "icon_sparkles" },
  { file: "sun.mjs", fn: "icon_sun" },
  { file: "swords.mjs", fn: "icon_swords" },
  { file: "telescope.mjs", fn: "icon_telescope" },
  { file: "trash-2.mjs", fn: "icon_trash" },
  { file: "truck.mjs", fn: "icon_truck" },
  { file: "upload.mjs", fn: "icon_upload" },
  { file: "users.mjs", fn: "icon_users" },
  { file: "x.mjs", fn: "icon_x" },
];

type Node = [string, Record<string, string>];

function bloodString(value: string): string {
  return `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
}

function loadIconSource(file: string): string {
  const src = readFileSync(path.join(iconsDir, file), "utf8");
  const redirected = src.match(/export \{ default \} from '\.\/([^']+)'/);
  if (redirected) return loadIconSource(redirected[1]);
  return src;
}

function parseNodes(src: string): Node[] {
  const start = src.indexOf("node: [");
  if (start < 0) throw new Error("node array missing");
  const slice = src.slice(start);
  const nodes: Node[] = [];
  const tagRe = /\[\s*"([a-z]+)"\s*,\s*\{([\s\S]*?)\}\s*\]/g;
  let match: RegExpExecArray | null;
  while ((match = tagRe.exec(slice))) {
    const tag = match[1];
    const attrs: Record<string, string> = {};
    const attrRe = /([A-Za-z]+):\s*"([^"]*)"/g;
    let attr: RegExpExecArray | null;
    while ((attr = attrRe.exec(match[2]))) {
      if (attr[1] === "key") continue;
      attrs[attr[1]] = attr[2];
    }
    nodes.push([tag, attrs]);
  }
  if (nodes.length === 0) throw new Error("no nodes parsed");
  return nodes;
}

const lines = [
  "namespace archive.ui",
  "",
  "/// SVGs Lucide em uso. Gerado por scripts/blood-icons.ts. Licença no NOTICE.",
  "priv fn draw_svg<M>(mut v: web.View<M>, class: str, body: (mut web.View<M>) -> ()) {",
  '    v.el("svg", class: class) { v =>',
  '        v.attr("xmlns", "http://www.w3.org/2000/svg")',
  '        v.attr("viewBox", "0 0 24 24")',
  '        v.attr("fill", "none")',
  '        v.attr("stroke", "currentColor")',
  '        v.attr("stroke-width", "2")',
  '        v.attr("stroke-linecap", "round")',
  '        v.attr("stroke-linejoin", "round")',
  '        v.attr("aria-hidden", "true")',
  "        body(mut v)",
  "    }",
  "}",
  "",
];

for (const icon of ICONS) {
  const src = loadIconSource(icon.file);
  const nodes = parseNodes(src);
  lines.push(`pub fn ${icon.fn}<M>(mut v: web.View<M>, class: str = "size-4") {`);
  lines.push("    draw_svg(mut v, class) { v =>");
  for (const [tag, attrs] of nodes) {
    lines.push(`        v.el(${bloodString(tag)}) { v =>`);
    for (const [name, value] of Object.entries(attrs)) {
      const attr = name === "strokeWidth" ? "stroke-width" : name.replace(/[A-Z]/g, (ch) => `-${ch.toLowerCase()}`);
      lines.push(`            v.attr(${bloodString(attr)}, ${bloodString(value)})`);
    }
    lines.push("        }");
  }
  lines.push("    }");
  lines.push("}");
  lines.push("");
}

lines.push('test "x icon renders svg paths" {');
lines.push("    let html = web.render_html { v => icon_x(mut v) }");
lines.push('    assert html.contains("<svg")');
lines.push('    assert html.contains("M18 6 6 18")');
lines.push("}");
lines.push("");

writeFileSync(outFile, lines.join("\n"));
console.log(`wrote ${ICONS.length} icons to ${path.relative(root, outFile)}`);
