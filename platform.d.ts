interface InstallPrompt extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<unknown>;
}
interface WindowEventMap {
  beforeinstallprompt: InstallPrompt;
}
interface Navigator {
  standalone?: boolean;
  audioSession?: { type: string };
}
interface Window {
  woordTheme: {
    options: string[];
    preference: string;
    choose(value: string): void;
  };
  showSaveFilePicker?(options: {
    id: string;
    suggestedName: string;
    types: { description: string; accept: Record<string, string[]> }[];
  }): Promise<FileSystemFileHandle>;
}
