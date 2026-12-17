export const runtime = 'edge';
import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-black via-neutral-900 to-brand">
      <div className="w-full max-w-md">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-white mb-2">GymSaaS</h1>
          <p className="text-gray-400">Registra tu gimnasio y comienza gratis</p>
        </div>
        <SignUp
          routing="path"
          path="/sign-up"
          appearance={{
            elements: {
              rootBox: "mx-auto",
              card: "bg-gray-900 border border-gray-800",
            }
          }}
          forceRedirectUrl="/onboarding"
          fallbackRedirectUrl="/onboarding"
          signInUrl="/sign-in"
        />
      </div>
    </div>
  );
}
