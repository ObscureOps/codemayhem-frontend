import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2, Code2, Play, Send } from 'lucide-react'
import { Heading, Body, Mono } from '../design/typography'

const steps = [
  {
    number: '01',
    icon: Code2,
    title: 'Explore the problem set',
    description: 'Open Problems to browse challenges. Each problem shows its language; difficulty metadata is not part of the deployed schema. Open a challenge to read the statement and starter code.',
    link: '/problems',
    action: 'BROWSE PROBLEMS',
  },
  {
    number: '02',
    icon: Play,
    title: 'Practice in Freestyle',
    description: 'Use the standalone workspace to create or import source files, select an available compiler, provide standard input, and run your code.',
    link: '/freestyle',
    action: 'OPEN FREESTYLE',
  },
  {
    number: '03',
    icon: Send,
    title: 'Submit your solution',
    description: 'Read the statement and prepare your solution in the editor. Submissions are temporarily disabled until the backend compiler integration is corrected.',
    link: '/problems',
    action: 'CHOOSE A PROBLEM',
  },
  {
    number: '04',
    icon: CheckCircle2,
    title: 'Save your work in progress',
    description: 'Your latest editor attempt is saved to your account separately from the solved record. Likes, bookmarks and public solutions are not currently available in the deployed backend.',
    link: '/problems',
    action: 'VIEW YOUR PROBLEMS',
  },
]

export default function TutorialPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Mono size="sm" className="text-signal">CODEMAYHEM // FIELD GUIDE</Mono>
        <Heading level={1}>Getting started</Heading>
        <Body className="max-w-2xl text-graphite">
          A practical walkthrough of the features currently connected to the CodeMayhem API and compiler.
        </Body>
      </div>

      <div className="space-y-0 border-y border-graphite/25">
        {steps.map((step) => {
          const Icon = step.icon
          return (
            <article key={step.number} className="grid gap-4 border-b border-graphite/20 py-6 last:border-0 sm:grid-cols-[52px_1fr_auto] sm:items-start">
              <div className="flex items-center gap-3 sm:block">
                <span className="font-mono text-xs text-signal">{step.number}</span>
                <Icon size={18} className="text-graphite sm:mt-4" />
              </div>
              <div>
                <h2 className="text-base text-chalk">{step.title}</h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-graphite">{step.description}</p>
              </div>
              <Link to={step.link} className="inline-flex items-center gap-2 self-center font-mono text-[10px] text-signal underline underline-offset-4 hover:text-chalk">
                {step.action} <ArrowRight size={12} />
              </Link>
            </article>
          )
        })}
      </div>

      <p className="border-l-2 border-signal/60 pl-4 text-xs leading-5 text-graphite">
        Live battles, persistent tutorial progress, and private all-time solve statistics are not exposed by the supplied backend contract. This guide does not simulate those features.
      </p>
    </div>
  )
}
