import { render, screen } from '@testing-library/react';
import { userEvent } from '@testing-library/user-event';
import React from 'react';
import SitesList from './SitesList';

const getSiteError = (site: string): string | undefined =>
  site.includes('://') ? '请只填写域名' : undefined;

const renderSitesList = (sites: string[], showAllErrors = false) =>
  render(
    <SitesList
      getSiteError={getSiteError}
      handleChange={jest.fn()}
      helpText=""
      label="排除的网站"
      showAllErrors={showAllErrors}
      sites={sites}
    />,
  );

describe('SitesList', () => {
  it('shows a row error only after leaving the input', async () => {
    const user = userEvent.setup();
    renderSitesList(['https://example.com/a']);
    const input = screen.getByPlaceholderText('https://google.com');

    expect(screen.queryByText('请只填写域名')).not.toBeInTheDocument();
    await user.click(input);
    await user.tab();
    expect(screen.getByText('请只填写域名')).toHaveTextContent('请只填写域名');
    expect(input).toHaveAttribute('aria-invalid', 'true');
  });

  it('can show all errors after save is attempted', () => {
    renderSitesList(['https://example.com/a'], true);

    expect(screen.getByText('请只填写域名')).toHaveTextContent('请只填写域名');
  });

  it('clears the error when the value becomes valid', () => {
    const { rerender } = renderSitesList(['https://example.com/a'], true);

    rerender(
      <SitesList
        getSiteError={getSiteError}
        handleChange={jest.fn()}
        helpText=""
        label="排除的网站"
        showAllErrors
        sites={['example.com']}
      />,
    );
    expect(screen.queryByText('请只填写域名')).not.toBeInTheDocument();
  });

  it('does not validate lists without a validator', () => {
    render(
      <SitesList
        handleChange={jest.fn()}
        helpText=""
        label="包含的网站"
        sites={['https://example.com/a']}
      />,
    );

    expect(screen.queryByText('请只填写域名')).not.toBeInTheDocument();
  });

  it('shows a yellow non-blocking warning below the matching row', () => {
    render(
      <SitesList
        handleChange={jest.fn()}
        helpText=""
        label="排除的网站"
        sites={['192.168.*', '192.168.1.222']}
        warnings={[undefined, '已被第 1 条规则覆盖，可删除。']}
      />,
    );

    expect(screen.getByText('已被第 1 条规则覆盖，可删除。')).toHaveClass('text-warning');
  });

  it('shows the error instead of the warning when a row is invalid', () => {
    render(
      <SitesList
        getSiteError={getSiteError}
        handleChange={jest.fn()}
        helpText=""
        label="排除的网站"
        showAllErrors
        sites={['https://example.com/a']}
        warnings={['这条规则已被覆盖。']}
      />,
    );

    expect(screen.getByText('请只填写域名')).toHaveClass('invalid-feedback');
    expect(screen.queryByText('这条规则已被覆盖。')).not.toBeInTheDocument();
  });
});
