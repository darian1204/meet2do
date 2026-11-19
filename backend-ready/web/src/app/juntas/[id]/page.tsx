import DetalleJunta from '@/components/DetalleJunta';

export default async function PaginaJunta({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DetalleJunta id={id} />;
}
