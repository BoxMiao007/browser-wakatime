import React, { useCallback, useId, useState } from 'react';

type Props = {
  getSiteError?: (site: string) => string | undefined;
  handleChange: (sites: string[]) => void;
  helpText: React.ReactNode;
  label: string;
  projectNamePlaceholder?: string;
  showAllErrors?: boolean;
  sites: string[];
  urlPlaceholder?: string;
  warnings?: Array<string | undefined>;
};

export default function SitesList({
  getSiteError,
  handleChange,
  label,
  urlPlaceholder,
  sites,
  helpText,
  showAllErrors = false,
  warnings,
}: Props): JSX.Element {
  const listId = useId();
  const [blurredSites, setBlurredSites] = useState<number[]>([]);

  const handleAddNewSite = useCallback(() => {
    handleChange([...sites, '']);
  }, [handleChange, sites]);

  const handleUrlChangeForSite = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>, index: number) => {
      handleChange(sites.map((item, i) => (i === index ? event.target.value : item)));
    },
    [handleChange, sites],
  );

  const handleRemoveSite = useCallback(
    (index: number) => {
      setBlurredSites((current) =>
        current.filter((item) => item !== index).map((item) => (item > index ? item - 1 : item)),
      );
      handleChange(sites.filter((_, i) => i !== index));
    },
    [handleChange, sites],
  );

  const handleBlur = useCallback((index: number) => {
    setBlurredSites((current) => (current.includes(index) ? current : [...current, index]));
  }, []);

  return (
    <div className="form-group mb-4 d-flex flex-column gap-2">
      <label htmlFor={`${label}-siteList`} className="control-label">
        {label}
      </label>

      {sites.length > 0 ? (
        <div className="d-flex flex-column gap-2">
          {sites.map((site, i) => {
            const error = getSiteError?.(site);
            const showError = !!error && (showAllErrors || blurredSites.includes(i));
            const showWarning = !showError && !!warnings?.[i];
            const errorId = `${listId}-error-${i}`;
            const warningId = `${listId}-warning-${i}`;
            return (
              <div key={i} className="d-flex align-items-start gap-2">
                <div className="flex-fill">
                  <input
                    aria-describedby={showError ? errorId : showWarning ? warningId : undefined}
                    aria-invalid={showError}
                    placeholder={urlPlaceholder ?? 'https://google.com'}
                    className={`form-control ${showError ? 'is-invalid' : ''}`}
                    value={site}
                    onBlur={() => handleBlur(i)}
                    onChange={(e) => handleUrlChangeForSite(e, i)}
                  />
                  {showError ? (
                    <div id={errorId} className="invalid-feedback">
                      {error}
                    </div>
                  ) : null}
                  {showWarning ? (
                    <div id={warningId} className="small text-warning mt-1">
                      <i className="fa fa-fw fa-exclamation-triangle me-1" aria-hidden="true" />
                      {warnings[i]}
                    </div>
                  ) : null}
                </div>
                <button
                  type="button"
                  aria-label={`删除第 ${i + 1} 条网站`}
                  className="btn btn-sm btn-default"
                  onClick={() => handleRemoveSite(i)}
                >
                  <i className="fa fa-fw fa-times" />
                </button>
              </div>
            );
          })}
        </div>
      ) : null}

      <button type="button" onClick={handleAddNewSite} className="btn btn-default col-12">
        <i className="fa fa-fw fa-plus me-2" />
        添加网站
      </button>
      <div className="text-body-secondary">{helpText}</div>
    </div>
  );
}
