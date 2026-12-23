export class Notice {
  message: string;
  constructor(message: string | DocumentFragment, _timeout?: number) {
    this.message = typeof message === "string" ? message : (message.textContent ?? "");
  }
  setMessage(message: string | DocumentFragment): this {
    this.message = typeof message === "string" ? message : (message.textContent ?? "");
    return this;
  }
  hide(): void {}
}

export function arrayBufferToBase64(buffer: ArrayBuffer): string {
  return Buffer.from(buffer).toString("base64");
}

export interface RequestUrlParam {
  url: string;
  method?: string;
  headers?: Record<string, string>;
  body?: string | ArrayBuffer;
  throw?: boolean;
}

export interface RequestUrlResponse {
  status: number;
  headers: Record<string, string>;
  arrayBuffer: ArrayBuffer;
  json: unknown;
  text: string;
}

export async function requestUrl(_param: RequestUrlParam): Promise<RequestUrlResponse> {
  throw new Error("requestUrl is unavailable in unit tests; inject a fetcher");
}

export const Platform = {
  isDesktop: true,
  isMobile: false,
  isDesktopApp: true,
  isMobileApp: false,
  isIosApp: false,
  isAndroidApp: false,
  resourcePathPrefix: "",
};

export class TAbstractFile {
  path = "";
  name = "";
  parent: unknown = null;
  vault: unknown = null;
}

export class TFile extends TAbstractFile {
  basename = "";
  extension = "";
  stat = { ctime: 0, mtime: 0, size: 0 };
}

export class MarkdownView {
  contentEl: HTMLElement | null = null;
  file: TFile | null = null;
}
