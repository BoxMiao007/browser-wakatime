import React from 'react';
import { useSelector } from 'react-redux';
import { ReduxSelector } from '../types/store';
import { User } from '../types/user';

export default function NavBar(): JSX.Element {
  const user: User | undefined = useSelector(
    (selector: ReduxSelector) => selector.currentUser.user,
  );

  const signedInAs = () => {
    if (user) {
      return <p className="text-body-secondary">已登录</p>;
    } else {
      return <div />;
    }
  };

  const customRules = () => {
    if (user) {
      const url = 'https://wakatime.com';
      return (
        <li className="mb-2">
          <a
            target="_blank"
            href={`${url}/settings/rules`}
            rel="noreferrer"
            className="text-body-secondary link-underline link-underline-opacity-0 d-flex w-100 align-items-center"
          >
            <i className="fa fa-fw fa-filter me-2" />
            自定义规则
          </a>
        </li>
      );
    } else {
      return <div />;
    }
  };

  const dashboard = () => {
    if (user) {
      const url = 'https://wakatime.com';
      return (
        <li className="mb-2">
          <a
            target="_blank"
            href={url}
            rel="noreferrer"
            className="text-body-secondary link-underline link-underline-opacity-0 d-flex w-100 align-items-center"
          >
            <i className="fa fa-fw fa-tachometer me-2" />
            仪表盘
          </a>
        </li>
      );
    } else {
      return <div />;
    }
  };

  return (
    <nav className="navbar shadow-none" role="navigation">
      <div className="navbar-header d-flex w-100 justify-content-between">
        <a target="_blank" className="navbar-brand" href="https://wakatime.com" rel="noreferrer">
          <img src="graphics/wakatime-logo-48-white.png" />
          <div>WakaTime</div>
        </a>
        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#userInfoCollapse"
          aria-controls="userInfoCollapse"
          aria-expanded="false"
          aria-label="切换导航"
        >
          <span className="sr-only">切换导航</span>
          <i className="fa fa-fw fa-cogs" />
        </button>
      </div>

      <div className="collapse navbar-collapse mt-4" id="userInfoCollapse">
        {signedInAs()}
        <ul className="nav navbar-nav border-bottom pb-2">
          {customRules()}
          {dashboard()}
          <li className="dropdown">
            <a
              href="#"
              className="dropdown-toggle text-body-secondary link-underline link-underline-opacity-0 d-flex w-100 align-items-center"
              data-bs-toggle="dropdown"
              role="button"
              aria-expanded="false"
            >
              <i className="fa fa-fw fa-info me-2" />
              关于
              <span className="caret" />
            </a>
            <ul className="dropdown-menu shadow-none ms-4" role="menu">
              <li className="mb-2">
                <a
                  target="_blank"
                  href="https://github.com/wakatime/chrome-wakatime/issues"
                  rel="noreferrer"
                  className="text-body-secondary link-underline link-underline-opacity-0 d-flex w-100 align-items-center"
                >
                  <i className="fa fa-fw fa-bug me-2" />
                  反馈问题
                </a>
              </li>
              <li className="mb-2">
                <a
                  target="_blank"
                  href="https://github.com/wakatime/chrome-wakatime"
                  rel="noreferrer"
                  className="text-body-secondary link-underline link-underline-opacity-0 d-flex w-100 align-items-center"
                >
                  <i className="fa fa-fw fa-github me-2" />
                  GitHub 仓库
                </a>
              </li>
            </ul>
          </li>
        </ul>
      </div>
    </nav>
  );
}
