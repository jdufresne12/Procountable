import { SignIn } from '@clerk/nextjs'

export default function Page() {
    return (
        <main className='flex min-h-dvh w-full items-start justify-center px-4 py-8 sm:items-center'>
            <SignIn />
        </main>
    )
}
