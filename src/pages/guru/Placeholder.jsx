import Card from '../../components/ui/Card'

export default function Placeholder({ judul }) {
  return (
    <>
      <h1 className="text-2xl font-bold mb-4">{judul}</h1>
      <Card>
        <p className="text-center text-slate-500 py-10">
          Halaman <b>{judul}</b> akan dikerjakan di milestone berikutnya. 🚧
        </p>
      </Card>
    </>
  )
}
