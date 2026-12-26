import { SetMetadata } from '@nestjs/common';

export const IGNORE_BAD_LOGIN_KEY = 'ignoreBadLogin';

export const IgnoreBadLogin = () => SetMetadata(IGNORE_BAD_LOGIN_KEY, true);
