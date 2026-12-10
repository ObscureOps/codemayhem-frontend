import { Link } from 'react-router-dom'
import { ArrowRight, Bookmark, Code2, Play, Send, Share2 } from 'lucide-react'
import { Heading, Body, Mono } from '../design/typography'

const steps = [
  {
    number: '01',
    icon: Code2,
    title: 'Explore the problem set',
    description: 'Open Problems to browse challenges. Each problem shows its language and difficulty. Open a challenge to read the statement and starter code.',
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
    description: 'On a problem page, write your solution and submit it for the backend judge. The current judge responds synchronously with accepted or rejected results.',
    link: '/problems',
    action: 'CHOOSE A PROBLEM',
  },
  {
    number: '04',
    icon: Bookmark,
    title: 'Keep track of problems',
    description: 'Bookmark challenges to return to them later. Your latest editor attempt is saved separately from the judge result.',
    link: '/problems',
    action: 'VIEW YOUR PROBLEMS',
  },
  {
    number: '05',
    icon: Share2,
    title: 'Share a solved approach',
    description: 'Where the problem page offers the option, make your solved solution public. Public solutions can be viewed by other signed-in users and contribute to the public-solve leaderboard.',
    link: '/leaderboard',
    action: 'VIEW LEADERBOARD',
  },
]

export default function TutorialPage() {
  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <Mono size="label" className="text-signal">CODEMAYHEM // FIELD GUIDE</Mono>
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
