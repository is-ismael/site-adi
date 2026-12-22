import NoticeIcon, { NOTICE_ICONS } from "./NoticeIcon";
import type { NoticeIconId } from "@/lib/types";

export default function NoticeIconPicker({ value, onChange }: { value: NoticeIconId; onChange: (v: NoticeIconId) => void }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-1 font-semibold">Ícone no mural</legend>
      <div className="flex flex-wrap gap-2">
        {NOTICE_ICONS.map((i) => (
          <label
            key={i.id}
            className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-[10px] border px-3 text-sm font-bold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-blue-600 ${
              value === i.id ? "border-blue-600 bg-blue-50 text-brand" : "border-line text-slate-800"
            }`}
          >
            <input type="radio" name="av-icone" value={i.id} checked={value === i.id} onChange={() => onChange(i.id)} className="sr-only" />
            <NoticeIcon icon={i.id} />
            {i.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
