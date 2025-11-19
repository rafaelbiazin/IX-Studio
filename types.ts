export enum ModelType {
  WOMAN = 'mulher',
  MAN = 'homem',
  GIRL = 'menina',
  BOY = 'menino',
  BABY_GIRL = 'bebê menina',
  BABY_BOY = 'bebê menino'
}

export interface ProcessingState {
  status: 'idle' | 'compressing' | 'generating' | 'formatting' | 'complete' | 'error';
  message?: string;
}

export interface GeneratedImage {
  originalUrl: string;
  formattedUrl: string; // The 1280x1920 version
}
