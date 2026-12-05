import { loadTournament } from '@/lib/storage';
import { TournamentApp } from '@/components/TournamentApp';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { data, backend, warning } = await loadTournament();
  return (
    <TournamentApp
      initialData={data}
      initialBackend={backend}
      initialWarning={warning}
    />
  );
}
