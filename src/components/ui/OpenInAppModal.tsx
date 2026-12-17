"use client";

import type { ComponentProps } from "react";
import Modal from "./Modal";
import { site } from "@/config/site";

const ANDROID_PACKAGE = "com.quartermap.app";
// android.scheme in mapapp_rn app.json
const APP_SCHEME = "com.quartermap.app";

/**
 * On a phone, sends the visitor straight to the app: iOS opens the App Store page
 * (it shows "Open" when the app is installed), Android opens the app itself and
 * falls back to Google Play. On desktop, or when no store link is set yet,
 * it shows the modal with store badges.
 */
function openApp(): boolean {
  const ua = navigator.userAgent;
  const isIOS = /iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1);
  if (isIOS && site.iosUrl) {
    window.location.href = site.iosUrl;
    return true;
  }
  if (/Android/i.test(ua) && site.androidUrl) {
    const fallback = encodeURIComponent(site.androidUrl);
    window.location.href = `intent://#Intent;scheme=${APP_SCHEME};package=${ANDROID_PACKAGE};S.browser_fallback_url=${fallback};end`;
    return true;
  }
  return false;
}

export default function OpenInAppModal(props: Omit<ComponentProps<typeof Modal>, "intercept">) {
  return <Modal {...props} intercept={openApp} />;
}
