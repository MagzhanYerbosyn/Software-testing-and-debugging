import { Link } from 'react-router'

export default function Privacy() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-12">
      <h1>Privacy policy</h1>
      <p className="mt-3 leading-relaxed">Testing Final Prep is a free study site made by a student for classmates. Last updated: 23 December 2026.</p>

      <h2 className="mt-8">What is stored</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 leading-relaxed">
        <li><strong>From Google, when you sign in:</strong> your name, email address and profile picture. The site never sees your Google password and has no access to your Gmail, Drive or other Google data.</li>
        <li><strong>When you practise:</strong> which questions you answered, your points and the time.</li>
        <li><strong>Only in your browser:</strong> your sign-in session and the mock exam you are taking. The text of your long answers is not sent to the site.</li>
      </ul>

      <h2 className="mt-8">How it is used</h2>
      <p className="mt-3 leading-relaxed">Your account details are used to sign you in, and your results to show your progress. Nothing is sold, used for advertising or shared with other students. The person who runs the site can see stored data when maintaining the database.</p>

      <h2 className="mt-8">Where it is kept</h2>
      <p className="mt-3 leading-relaxed">Accounts and results are stored with Supabase. The site is hosted by Vercel, which may log technical details such as your IP address. Google handles the sign-in.</p>

      <h2 className="mt-8">Deleting your data</h2>
      <p className="mt-3 leading-relaxed">Your data is kept until you ask for it to be deleted. Write to the support email shown on the Google sign-in screen, and your account and results will be removed. You can also disconnect the site in your Google Account settings at any time.</p>

      <p className="mt-3 leading-relaxed"><Link to="/" className="text-link">Back to the site</Link></p>
    </main>
  )
}
