import { ACCESS_TOKEN } from "@gc-digital-talent/auth";
import { STORED_LOCALE } from "@gc-digital-talent/i18n";

import { API_PSC_QUESTIONNAIRE_ENDPOINT } from "~/constants/talentSearchConstants";

class UnknownError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UnknownError";
  }
}

interface JSONResponse {
  url?: string;
  serviceResponse?: string;
  errorDetail?: string;
}

export async function getUrl(): Promise<string> {
  const response = await fetch(API_PSC_QUESTIONNAIRE_ENDPOINT, {
    method: "GET",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + localStorage.getItem(ACCESS_TOKEN),
      "Accept-Language": localStorage.getItem(STORED_LOCALE) ?? "en",
    },
  });

  const body: JSONResponse = (await response.json()) as JSONResponse;
  if (response.ok && body.url) {
    return body.url;
  } else {
    const errorCode = `${response.status} - ${response.statusText}`;
    const error = new UnknownError(errorCode);
    return Promise.reject(error);
  }
}
