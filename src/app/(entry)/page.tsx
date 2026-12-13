import { permanentRedirect } from 'next/navigation';
import { DEFAULT_LOCALE } from '@/i18n/config';

export default function RootRedirectPage() {
  permanentRedirect(`/${DEFAULT_LOCALE}`);
}

