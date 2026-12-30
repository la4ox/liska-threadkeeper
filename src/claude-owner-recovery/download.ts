import { PrivateRecoveryDownloader } from '../lib/private-recovery-download';

export {
  DOWNLOAD_LATE_MS,
  DOWNLOAD_TIMEOUT_MS,
  type DownloadState,
} from '../lib/private-recovery-download';

export class RecoveryDownloader extends PrivateRecoveryDownloader {
  constructor() {
    super('claude-owner');
  }
}
