export const HOME = window.location.origin + window.location.pathname;
export const projectURL = (id) => `${HOME}?p=${id}`;
export const goHome = () => window.location.assign(HOME);
export const goToProject = (id) => window.location.assign(projectURL(id));
