import Card from '../ui/Card'

export default function NotificationList({ items }) {
  return (
    <Card title="Notifikasi">
      <ul className="space-y-3 text-sm">
        {items.map((n) => (
          <li key={n.judul} className="flex gap-2">
            <span aria-hidden="true">{n.ikon}</span>
            <div>
              {n.judul}
              <div className="text-xs text-slate-500">{n.ket}</div>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  )
}
