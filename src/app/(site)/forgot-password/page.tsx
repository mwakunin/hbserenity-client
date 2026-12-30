import { ForgotPasswordForm } from "@/components/password-forms";
import { requireOpenSite } from "@/lib/site";

export const metadata = { title: "Forgot your password?" };

export default async function ForgotPasswordPage() {
  await requireOpenSite();

  return (
    <div className="px-4 py-10">
      <h1 className="font-headline text-2xl text-on-surface">Forgot your password?</h1>
      <p className="mt-2 text-sm text-on-surface-variant">
        Enter the email address of your account, and we will send you a link to set a new one.
      </p>
      <ForgotPasswordForm />
    </div>
  );
}
