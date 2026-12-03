import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import config, { SuccessOrFailType } from '../config/config';
import apiKeyInvalid from '../utils/apiKey';
import {
  getExclusionRuleWarnings,
  normalizeExclusionRules,
  parseExclusionRule,
} from '../utils/exclusionRules';
import { IS_CHROME } from '../utils/operatingSystem';
import { getSettings, ProjectName, saveSettings, Settings } from '../utils/settings';
import { logUserIn } from '../utils/user';
import CustomProjectNameList from './CustomProjectNameList';
import SitesList from './SitesList';

interface State extends Settings {
  alertText: string;
  alertType: SuccessOrFailType;
  loading: boolean;
}

export default function Options(): JSX.Element {
  const [showDenyErrors, setShowDenyErrors] = useState(false);
  const [state, setState] = useState<State>({
    alertText: config.alert.success.text,
    alertType: config.alert.success.type,
    allowList: [],
    apiKey: '',
    apiUrl: config.apiUrl,
    customProjectNames: [],
    denyList: [],
    extensionStatus: 'allGood',
    hostname: '',
    loading: false,
    loggingEnabled: true,
    loggingStyle: config.loggingStyle,
    loggingType: config.loggingType,
    socialMediaSites: config.socialMediaSites,
    theme: config.theme,
    trackSocialMedia: config.trackSocialMedia,
  });

  const isApiKeyValid = useMemo(() => apiKeyInvalid(state.apiKey) === '', [state.apiKey]);
  const hasDenyListErrors = useMemo(
    () =>
      state.loggingStyle === 'deny' &&
      state.denyList.some((rule) => !!parseExclusionRule(rule).error),
    [state.denyList, state.loggingStyle],
  );
  const denyListWarnings = useMemo(
    () => (state.loggingStyle === 'deny' ? getExclusionRuleWarnings(state.denyList) : []),
    [state.denyList, state.loggingStyle],
  );

  const loggingStyleRef = useRef(null);

  const restoreSettings = useCallback(async () => {
    const settings = await getSettings();
    setState((oldState) => ({
      ...oldState,
      ...settings,
    }));
  }, []);

  useEffect(() => {
    void restoreSettings();
  }, [restoreSettings]);

  const handleSubmit = async () => {
    if (state.loading) return;
    if (hasDenyListErrors) {
      setShowDenyErrors(true);
      return;
    }
    setShowDenyErrors(false);
    setState((oldState) => ({ ...oldState, loading: true }));
    await saveSettings({
      allowList: state.allowList.filter((item) => !!item.trim()),
      apiKey: state.apiKey,
      apiUrl: state.apiUrl,
      customProjectNames: state.customProjectNames.filter(
        (item) => !!item.url.trim() && !!item.projectName.trim(),
      ),
      denyList:
        state.loggingStyle === 'deny'
          ? normalizeExclusionRules(state.denyList)
          : state.denyList.filter((item) => !!item.trim()),
      extensionStatus: state.extensionStatus,
      hostname: state.hostname,
      loggingEnabled: state.loggingEnabled,
      loggingStyle: state.loggingStyle,
      loggingType: state.loggingType,
      socialMediaSites: state.socialMediaSites.filter((item) => !!item.trim()),
      theme: state.theme,
      trackSocialMedia: state.trackSocialMedia,
    });
    setState(state);
    await logUserIn(state.apiKey);
    if (IS_CHROME) {
      window.close();
    }
  };

  const updateDenyListState = useCallback((denyList: string[]) => {
    setState((oldState) => ({
      ...oldState,
      denyList,
    }));
  }, []);

  const updateAllowListState = useCallback((allowList: string[]) => {
    setState((oldState) => ({
      ...oldState,
      allowList,
    }));
  }, []);

  const updateCustomProjectNamesState = useCallback((customProjectNames: ProjectName[]) => {
    setState((oldState) => ({
      ...oldState,
      customProjectNames,
    }));
  }, []);

  const updateLoggingStyle = useCallback((style: string) => {
    setState((oldState) => ({
      ...oldState,
      loggingStyle: style === 'allow' ? 'allow' : 'deny',
    }));
  }, []);

  const updateLoggingType = useCallback((type: string) => {
    setState((oldState) => ({
      ...oldState,
      loggingType: type === 'url' ? 'url' : 'domain',
    }));
  }, []);

  const toggleSocialMedia = useCallback(() => {
    setState((oldState) => ({
      ...oldState,
      trackSocialMedia: !oldState.trackSocialMedia,
    }));
  }, []);

  const loggingStyle = useCallback(() => {
    // TODO: rewrite SitesList to be structured inputs instead of textarea

    if (state.loggingStyle == 'deny') {
      return (
        <SitesList
          getSiteError={(site) => parseExclusionRule(site).error}
          handleChange={updateDenyListState}
          label="排除的网站"
          showAllErrors={showDenyErrors}
          sites={state.denyList}
          urlPlaceholder="example.com"
          warnings={denyListWarnings}
          helpText={
            <ul className="small mb-0 ps-3">
              <li>按域名生效：添加一次即排除该域名下的所有页面。</li>
              <li>可填域名、IP、localhost 或 * 通配符，无需协议、路径和端口。</li>
              <li>
                例：<code>youtube.com</code>、<code>*google*</code>、<code>*.example.com</code>
              </li>
            </ul>
          }
        />
      );
    }
    return (
      <SitesList
        handleChange={updateAllowListState}
        label="包含的网站"
        sites={state.allowList}
        projectNamePlaceholder="http://google.com&#10;http://myproject.com/MyProject"
        helpText="只记录这些网站。"
      />
    );
  }, [
    state.allowList,
    state.denyList,
    state.loggingStyle,
    denyListWarnings,
    showDenyErrors,
    updateAllowListState,
    updateDenyListState,
  ]);

  return (
    <div className="container">
      <div className="row">
        <div className="col-md-12">
          <form className="form-horizontal">
            <div className="form-group mb-4">
              <label htmlFor="apiKey" className="form-label mb-0">
                API Key
              </label>
              <input
                id="apiKey"
                autoFocus={true}
                type="text"
                className={`form-control ${isApiKeyValid ? '' : 'is-invalid'}`}
                placeholder="粘贴 WakaTime API Key"
                value={state.apiKey}
                onChange={(e) => setState({ ...state, apiKey: e.target.value })}
              />
            </div>

            <div className="form-group mb-4">
              <label htmlFor="loggingStyle" className="form-label">
                记录方式
              </label>
              <select
                id="loggingStyle"
                ref={loggingStyleRef}
                className="form-control"
                value={state.loggingStyle}
                onChange={(e) => updateLoggingStyle(e.target.value)}
              >
                <option value="deny">记录所有网站，排除下方列表</option>
                <option value="allow">仅记录下方列表中的网站</option>
              </select>
            </div>

            {loggingStyle()}

            <div className="form-group mb-4">
              <label htmlFor="loggingType" className="form-label">
                记录粒度
              </label>
              <select
                id="loggingType"
                className="form-control"
                value={state.loggingType}
                onChange={(e) => updateLoggingType(e.target.value)}
              >
                <option value="domain">仅域名</option>
                <option value="url">完整 URL</option>
              </select>
            </div>

            <div className="form-group mb-4">
              <label htmlFor="selectHost" className="form-label mb-0">
                主机名
              </label>
              <input
                id="selectHost"
                type="text"
                className="form-control"
                value={state.hostname}
                onChange={(e) => setState({ ...state, hostname: e.target.value })}
              />
              <span className="text-body-secondary">
                本机名称，可留空，默认使用 &apos;Unknown Hostname&apos;。
              </span>
            </div>

            <CustomProjectNameList
              sites={state.customProjectNames}
              label="自定义项目名"
              handleChange={updateCustomProjectNamesState}
              helpText=""
            />

            <div className="form-group mb-4">
              <label htmlFor="apiUrl" className="form-label mb-0">
                API 地址
              </label>

              <input
                id="apiUrl"
                type="text"
                className="form-control"
                value={state.apiUrl}
                onChange={(e) => setState({ ...state, apiUrl: e.target.value })}
                placeholder="https://api.wakatime.com/api/v1"
              />
              <span className="help-block">https://api.wakatime.com/api/v1</span>
            </div>

            <div className="form-group row mb-4">
              <div className="col-lg-10 col-lg-offset-2 space-between align-items-center">
                <div>
                  <input
                    type="checkbox"
                    className="me-2"
                    checked={state.trackSocialMedia}
                    onChange={toggleSocialMedia}
                  />
                  <span onClick={toggleSocialMedia}>记录社交媒体网站</span>
                </div>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  data-bs-toggle="modal"
                  data-bs-target="#socialSitesModal"
                >
                  网站列表
                </button>
                <div
                  className="modal fade"
                  id="socialSitesModal"
                  role="dialog"
                  aria-labelledby="socialSitesModalLabel"
                >
                  <div className="modal-dialog" role="document">
                    <div className="modal-content">
                      <div className="modal-header">
                        <h4 className="modal-title fs-5" id="socialSitesModalLabel">
                          社交媒体网站
                        </h4>
                        <button
                          type="button"
                          className="btn-close"
                          data-bs-dismiss="modal"
                          aria-label="关闭"
                        />
                      </div>
                      <div className="modal-body">
                        <SitesList
                          handleChange={(socialMediaSites) => {
                            setState((oldState) => ({
                              ...oldState,
                              socialMediaSites,
                            }));
                          }}
                          label="网站"
                          sites={state.socialMediaSites}
                          helpText="这些社交网站不会出现在报告中。"
                        />
                      </div>
                      <div className="modal-footer">
                        <button type="button" className="btn btn-primary" data-bs-dismiss="modal">
                          关闭
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="form-group mb-4">
              <div className="d-grid gap-2 col-6 ">
                <button
                  type="button"
                  className={`btn btn-primary ${state.loading ? 'disabled' : ''}`}
                  disabled={state.loading}
                  data-loading-text="保存中..."
                  onClick={handleSubmit}
                >
                  保存
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
