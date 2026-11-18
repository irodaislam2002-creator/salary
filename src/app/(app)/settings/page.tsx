import { DeleteAccount } from '@/components/settings/delete-account';
import { PreferencesForm } from '@/components/settings/preferences-form';
import { ProfileForm } from '@/components/settings/profile-form';
import { SignInMethods } from '@/components/settings/sign-in-methods';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardTitle } from '@/components/ui/card';
import { requireUser } from '@/lib/session';
import { getSignInMethods } from '@/server/queries/account';
import { getUserSettings } from '@/server/queries/settings';

export const metadata = { title: 'Настройки' };

export default async function Page() {
  const user = await requireUser();
  const [settings, methods] = await Promise.all([
    getUserSettings(user.id),
    getSignInMethods(user.id),
  ]);
  const googleAvailable = Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);

  return (
    <>
      <PageHeader title="Настройки" description="Профиль, валюта, вход и безопасность" />
      <div className="grid max-w-3xl grid-cols-[minmax(0,1fr)] gap-6">
        <Card>
          <CardTitle className="mb-4">Профиль</CardTitle>
          <ProfileForm name={user.name} email={user.email} image={user.image ?? null} />
        </Card>
        <Card>
          <CardTitle className="mb-4">Предпочтения</CardTitle>
          <PreferencesForm
            currency={settings.currency}
            weekStartsOn={settings.weekStartsOn as 0 | 1}
          />
        </Card>
        <Card>
          <CardTitle className="mb-4">Способы входа</CardTitle>
          <SignInMethods
            hasPassword={methods.hasPassword}
            hasGoogle={methods.hasGoogle}
            googleAvailable={googleAvailable}
          />
        </Card>
        <Card>
          <CardTitle className="text-danger mb-4">Опасная зона</CardTitle>
          <DeleteAccount email={user.email} hasPassword={methods.hasPassword} />
        </Card>
      </div>
    </>
  );
}
