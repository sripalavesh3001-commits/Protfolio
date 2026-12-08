import { Trophy } from 'lucide-react'
import { achCopy } from '../config/site'
import { useAchievements } from '../api/content'
import { SectionState } from './AsyncState'
import RecognitionPreview from './RecognitionPreview'
import AchievementCard from './recognition/AchievementCard'

export default function AchievementsPreview() {
  const res = useAchievements()
  if (!res.data) return <SectionState id="achievements-preview" alt loading={res.loading} error={res.error} onRetry={res.reload} />
  const list = res.data.slice(0, 3)
  return (
    <RecognitionPreview id="achievements-preview" alt label={achCopy.label} heading={`${achCopy.heading} ${achCopy.accent}`} sub={achCopy.previewSub}
      cta={achCopy.previewCta} to="/achievements" emptyIcon={Trophy} emptyText="Awards and recognitions will be displayed here once they are added." count={list.length}>
      {list.map((a, i) => <li key={a.id} className="w-full max-w-md sm:w-[22rem]"><AchievementCard item={a} variant="compact" delay={0.1 * i} /></li>)}
    </RecognitionPreview>
  )
}
