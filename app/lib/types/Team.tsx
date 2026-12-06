interface SocialAccount {
  _type: string,
  url: string
}

export interface TeamDetail {
  handle: string,
  title: string,
  roleKey: string,
  avatar?: string,
  socialAccounts: SocialAccount[];
}
