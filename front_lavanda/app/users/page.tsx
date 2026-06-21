"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import DashboardShell from "@/components/dashboard-shell"
import { useToast } from "@/hooks/use-toast"
import { register, getAllUsers, updateUser, deleteUser, AuthUser } from "@/lib/api/auth"
import { Loader2, UserPlus, Pencil, Trash2, Users } from "lucide-react"

type UserRole = "ADMIN" | "MANAGER" | "CASHIER" | "FLORIST"

const ROLE_LABELS: Record<UserRole, string> = {
  ADMIN: "Администратор",
  MANAGER: "Менеджер",
  CASHIER: "Кассир",
  FLORIST: "Флорист",
}

const ROLE_COLORS: Record<UserRole, string> = {
  ADMIN: "bg-purple-100 text-purple-800",
  MANAGER: "bg-blue-100 text-blue-800",
  CASHIER: "bg-green-100 text-green-800",
  FLORIST: "bg-pink-100 text-pink-800",
}

type UserForm = {
  id?: number
  username: string
  email: string
  fullName: string
  password: string
  role: UserRole
}

const DEFAULT_FORM: UserForm = {
  username: "",
  email: "",
  fullName: "",
  password: "",
  role: "FLORIST",
}

export default function UsersPage() {
  const [users, setUsers] = useState<AuthUser[]>([])
  const [loading, setLoading] = useState(true)
  const [form, setForm] = useState<UserForm>(DEFAULT_FORM)
  const [saving, setSaving] = useState(false)
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false)
  const [selectedUser, setSelectedUser] = useState<AuthUser | null>(null)
  const { toast } = useToast()

  const loadUsers = async () => {
    try {
      setLoading(true)
      const data = await getAllUsers()
      setUsers(data)
    } catch (error) {
      toast({
        title: "Ошибка",
        description: "Не удалось загрузить список пользователей",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadUsers()
  }, [])

  const handleCreate = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (saving) return

    setSaving(true)
    try {
      await register({
        username: form.username.trim(),
        email: "",
        fullName: form.fullName.trim(),
        password: form.password,
        role: form.role,
      })

      toast({
        title: "Учётка создана",
        description: `Пользователь ${form.username} добавлен`,
      })
      setForm(DEFAULT_FORM)
      loadUsers()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Не удалось создать учётку"
      toast({
        title: "Ошибка",
        description: message,
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleEdit = (user: AuthUser) => {
    setSelectedUser(user)
    setForm({
      id: user.id,
      username: user.username,
      email: user.email,
      fullName: user.fullName,
      password: "",
      role: user.role as UserRole,
    })
    setIsEditDialogOpen(true)
  }

  const handleUpdate = async () => {
    if (!form.id || saving) return

    setSaving(true)
    try {
      await updateUser({
        id: form.id,
        username: form.username.trim(),
        email: "",
        fullName: form.fullName.trim(),
        password: form.password || undefined,
        role: form.role,
      })

      toast({
        title: "Учётка обновлена",
        description: `Пользователь ${form.username} обновлён`,
      })
      setIsEditDialogOpen(false)
      setForm(DEFAULT_FORM)
      loadUsers()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Не удалось обновить учётку"
      toast({
        title: "Ошибка",
        description: message,
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteClick = (user: AuthUser) => {
    setSelectedUser(user)
    setIsDeleteDialogOpen(true)
  }

  const handleDelete = async () => {
    if (!selectedUser || saving) return

    setSaving(true)
    try {
      await deleteUser(selectedUser.id)

      toast({
        title: "Учётка удалена",
        description: `Пользователь ${selectedUser.username} удалён`,
      })
      setIsDeleteDialogOpen(false)
      setSelectedUser(null)
      loadUsers()
    } catch (error) {
      const message = error instanceof Error ? error.message : "Не удалось удалить учётку"
      toast({
        title: "Ошибка",
        description: message,
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <DashboardShell allowedRoles={["ADMIN"]}>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold">Учётные записи</h1>
          <p className="text-sm text-muted-foreground">
            Управление доступом в систему. Всего пользователей: {users.length}
          </p>
        </div>
      </div>

      {/* Список пользователей */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-5 w-5" />
            Все учётные записи
          </CardTitle>
          <CardDescription>Список всех пользователей системы с возможностью редактирования и удаления</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : users.length === 0 ? (
            <p className="text-center text-muted-foreground py-8">Нет пользователей</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>ID</TableHead>
                  <TableHead>Логин</TableHead>
                  <TableHead>Полное имя</TableHead>
                  <TableHead>Роль</TableHead>
                  <TableHead className="text-right">Действия</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-mono text-sm">{user.id}</TableCell>
                    <TableCell className="font-medium">{user.username}</TableCell>
                    <TableCell>{user.fullName}</TableCell>
                    <TableCell>
                      <Badge className={ROLE_COLORS[user.role as UserRole] || "bg-gray-100"}>
                        {ROLE_LABELS[user.role as UserRole] || user.role}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(user)}>
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDeleteClick(user)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Форма создания */}
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UserPlus className="h-5 w-5" />
            Новая учётка
          </CardTitle>
          <CardDescription>Создание новой учётной записи.</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-4" onSubmit={handleCreate}>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="username">Логин *</Label>
                <Input
                  id="username"
                  value={form.username}
                  onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
                  placeholder="login"
                  autoComplete="username"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="fullName">Полное имя *</Label>
                <Input
                  id="fullName"
                  value={form.fullName}
                  onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
                  placeholder="Иван Иванов"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Пароль *</Label>
              <Input
                id="password"
                type="password"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="••••••"
                autoComplete="new-password"
                required
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Роль *</Label>
              <Select
                value={form.role}
                onValueChange={(value) => setForm((prev) => ({ ...prev, role: value as UserRole }))}
              >
                <SelectTrigger id="role">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Администратор</SelectItem>
                  <SelectItem value="MANAGER">Менеджер</SelectItem>
                  <SelectItem value="CASHIER">Кассир</SelectItem>
                  <SelectItem value="FLORIST">Флорист</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end">
              <Button type="submit" disabled={saving}>
                {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Создать учётку
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Диалог редактирования */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Редактировать учётку</DialogTitle>
            <DialogDescription>Измените данные пользователя. Оставьте пароль пустым, чтобы не менять его.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Логин</Label>
              <Input
                value={form.username}
                onChange={(e) => setForm((prev) => ({ ...prev, username: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Полное имя</Label>
              <Input
                value={form.fullName}
                onChange={(e) => setForm((prev) => ({ ...prev, fullName: e.target.value }))}
              />
            </div>
            <div className="space-y-2">
              <Label>Новый пароль (оставьте пустым, чтобы не менять)</Label>
              <Input
                type="password"
                value={form.password}
                onChange={(e) => setForm((prev) => ({ ...prev, password: e.target.value }))}
                placeholder="••••••"
              />
            </div>
            <div className="space-y-2">
              <Label>Роль</Label>
              <Select
                value={form.role}
                onValueChange={(value) => setForm((prev) => ({ ...prev, role: value as UserRole }))}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ADMIN">Администратор</SelectItem>
                  <SelectItem value="MANAGER">Менеджер</SelectItem>
                  <SelectItem value="CASHIER">Кассир</SelectItem>
                  <SelectItem value="FLORIST">Флорист</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleUpdate} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Сохранить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Диалог удаления */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Удалить учётку?</DialogTitle>
            <DialogDescription>
              Вы уверены, что хотите удалить пользователя <strong>{selectedUser?.username}</strong>? Это действие нельзя отменить.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Отмена
            </Button>
            <Button variant="destructive" onClick={handleDelete} disabled={saving}>
              {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Удалить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DashboardShell>
  )
}
