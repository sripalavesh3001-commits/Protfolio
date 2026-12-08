import { Trophy } from 'lucide-react'
import { achCopy } from '../config/site'
import { useAchievements } from '../api/content'
import { achievementCategories } from '../data/achievements'
import RecognitionListPage from '../components/recognition/RecognitionListPage'
import AchievementCard from '../components/recognition/AchievementCard'

export default function AchievementsPage() {
  const res = useAchievements()
  return (
    <RecognitionListPage title="Achievements" label={achCopy.label} heading={achCopy.heading} accent={achCopy.accent} sub={achCopy.sub}
      items={res.data ?? []} loading={res.loading && !res.data} error={res.data ? undefined : res.error} onRetry={res.reload} categories={achievementCategories} noun="achievement" emptyText={achCopy.empty} EmptyIcon={Trophy}
      renderCard={(a, i) => <AchievementCard item={a} delay={0.06 * (i % 3)} />} />
  )
}
