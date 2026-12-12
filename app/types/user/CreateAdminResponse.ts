/** POST /admin/users/admins (super admin). temporary_password hanya ada di respons ini; BE menyimpan hash-nya saja. */
export interface CreateAdminResponse {
  user_id: number
  username: string
  email: string
  role: string
  temporary_password: string
}
