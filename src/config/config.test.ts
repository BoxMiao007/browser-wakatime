import { Browser } from 'webextension-polyfill';
import config from './config';

jest.mock<typeof import('webextension-polyfill')>('webextension-polyfill', () => {
  return {
    runtime: {
      getManifest: () => {
        return { version: 'test-version' };
      },
    },
  } as Browser;
});

describe('wakatime config', () => {
  it('snapshot of config', () => {
    expect(config).toMatchInlineSnapshot(`
      {
        "alert": {
          "failure": {
            "text": "保存设置时出错！",
            "type": "danger",
          },
          "success": {
            "text": "设置已保存！",
            "type": "success",
          },
        },
        "apiKey": "",
        "apiKeyApiEndPoint": "/users/current/get_api_key",
        "apiUrl": "https://api.wakatime.com/api/v1",
        "colors": {
          "allGood": "",
          "lightTheme": "white",
          "notSignedIn": "red",
          "trackingDisabled": "gray",
        },
        "detectionIntervalInSeconds": 60,
        "devSites": [
          "codepen.io",
          "codewars.com",
          "dev.to",
          "github.com",
          "hackerrank.com",
          "leetcode.com",
          "developer.mozilla.org",
          "stackoverflow.com",
          "udemy.com",
          "w3schools.com",
        ],
        "heartbeatApiEndPoint": "/users/current/heartbeats.bulk",
        "hostname": "",
        "loggingEnabled": true,
        "loggingStyle": "deny",
        "loggingType": "domain",
        "logoutUserUrl": "https://wakatime.com/logout",
        "name": "WakaTime",
        "nonTrackableSites": [
          "chrome://",
          "about:",
        ],
        "queueName": "heartbeatsQueue",
        "socialMediaSites": [
          "facebook.com",
          "instagram.com",
          "linkedin.com",
          "pinterest.com",
          "reddit.com",
          "snapchat.com",
          "tiktok.com",
          "twitter.com",
          "whatsapp.com",
          "x.com",
          "youtube.com",
        ],
        "states": [
          "allGood",
          "trackingDisabled",
          "notSignedIn",
          "ignored",
        ],
        "statusBarApiEndPoint": "/users/current/statusbar/today",
        "theme": "light",
        "tooltips": {
          "allGood": "",
          "ignored": "此网址已被忽略",
          "notSignedIn": "未登录",
          "trackingDisabled": "未在记录",
        },
        "trackSocialMedia": true,
        "version": "test-version",
      }
    `);
  });
});
