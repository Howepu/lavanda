"use client"

import { useState, useEffect } from "react"
import { DashboardHeader } from "@/components/dashboard-header"
import { DashboardSidebar } from "@/components/dashboard-sidebar"
import { ProtectedRoute } from "@/components/protected-route"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Plus, Filter, Users, UserCheck, Clock, Calendar, Loader2, RefreshCw, CalendarDays, Timer, Briefcase } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useEmployees, useEmployeeStatistics, useEmployeeMutations } from "@/hooks/use-employees"
import { useSchedules } from "@/hooks/use-schedules"
import { useTimeEntries } from "@/hooks/use-time-entries"
import { useVacations } from "@/hooks/use-vacations"
import { EmployeeDto, EmployeeStatus, Department, CreateEmployeeRequest, UpdateEmployeeRequest,
  WorkScheduleDto, CreateWorkScheduleRequest, TimeEntryDto, VacationDto, VacationStatus, ShiftType,
  VacationType, ClockInRequest, ClockOutRequest, CreateVacationRequest, ApproveVacationRequest, RejectVacationRequest } from "@/lib/api/types"
import { useToast } from "@/hooks/use-toast"

// Маппинг статусов для отображения
const STATUS_LABELS: Record<EmployeeStatus, string> = {
  'ACTIVE': 'Активен',
  'ON_VACATION': 'В отпуске',
  'ON_SICK_LEAVE': 'На больничном',
  'INACTIVE': 'Неактивен',
  'TERMINATED': 'Уволен',
}

const DEPARTMENT_LABELS: Record<Department, string> = {
  'MANAGEMENT': 'Управление',
  'SALES': 'Продажи',
  'PRODUCTION': 'Производство',
  'DELIVERY': 'Доставка',
  'FINANCE': 'Финансы',
  'HR': 'HR',
}

const SHIFT_TYPE_LABELS: Record<ShiftType, string> = {
  'MORNING': 'Утренняя (08:00-16:00)',
  'DAY': 'Дневная (12:00-20:00)',
  'EVENING': 'Вечерняя (16:00-00:00)',
  'NIGHT': 'Ночная (00:00-08:00)',
  'FULL_DAY': 'Полный день (08:00-20:00)',
}

const VACATION_TYPE_LABELS: Record<VacationType, string> = {
  'PAID': 'Оплачиваемый',
  'UNPAID': 'Без сохранения ЗП',
  'SICK': 'Больничный',
  'MATERNITY': 'Декретный',
  'STUDY': 'Учебный',
}

const VACATION_STATUS_LABELS: Record<VacationStatus, string> = {
  'PENDING': 'На согласовании',
  'APPROVED': 'Утверждён',
  'REJECTED': 'Отклонён',
  'CANCELLED': 'Отменён',
}

// Fallback mock data when API is not available
const MOCK_EMPLOYEES: EmployeeDto[] = [
  {
    id: 1,
    fullName: "Анна Смирнова",
    position: "Флорист",
    department: "PRODUCTION",
    email: "anna.smirnova@company.com",
    phone: "+7 (999) 111-22-33",
    status: "ACTIVE",
    hireDate: "2023-03-15",
    salary: 45000,
    createdAt: "2023-03-15T00:00:00",
    updatedAt: "2023-03-15T00:00:00",
  },
  {
    id: 2,
    fullName: "Михаил Петров",
    position: "Курьер",
    department: "DELIVERY",
    email: "mikhail.petrov@company.com",
    phone: "+7 (999) 222-33-44",
    status: "ACTIVE",
    hireDate: "2023-06-01",
    salary: 35000,
    createdAt: "2023-06-01T00:00:00",
    updatedAt: "2023-06-01T00:00:00",
  },
  {
    id: 3,
    fullName: "Елена Козлова",
    position: "Менеджер по продажам",
    department: "SALES",
    email: "elena.kozlova@company.com",
    phone: "+7 (999) 333-44-55",
    status: "ACTIVE",
    hireDate: "2022-11-10",
    salary: 55000,
    createdAt: "2022-11-10T00:00:00",
    updatedAt: "2022-11-10T00:00:00",
  },
  {
    id: 4,
    fullName: "Дмитрий Волков",
    position: "Администратор",
    department: "MANAGEMENT",
    email: "dmitry.volkov@company.com",
    phone: "+7 (999) 444-55-66",
    status: "ACTIVE",
    hireDate: "2022-01-20",
    salary: 65000,
    createdAt: "2022-01-20T00:00:00",
    updatedAt: "2022-01-20T00:00:00",
  },
  {
    id: 5,
    fullName: "Ольга Морозова",
    position: "Бухгалтер",
    department: "FINANCE",
    email: "olga.morozova@company.com",
    phone: "+7 (999) 555-66-77",
    status: "ON_VACATION",
    hireDate: "2023-08-05",
    salary: 50000,
    createdAt: "2023-08-05T00:00:00",
    updatedAt: "2023-08-05T00:00:00",
  },
]

export default function EmployeesPage() {
  const [isAddEmployeeOpen, setIsAddEmployeeOpen] = useState(false)
  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeDto | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [page, setPage] = useState(0)
  const [filterDept, setFilterDept] = useState("all")
  const [filterStatus, setFilterStatus] = useState("all")
  const [filterSalaryFrom, setFilterSalaryFrom] = useState("")
  const [filterSalaryTo, setFilterSalaryTo] = useState("")
  
  // Form state for new employee
  const [newEmployeeData, setNewEmployeeData] = useState({
    fullName: "",
    position: "",
    department: "PRODUCTION" as Department,
    email: "",
    phone: "",
    hireDate: "",
    salary: 0,
  })

  const { toast } = useToast()
  const { data: employeesData, loading: employeesLoading, error: employeesError, refetch: refetchEmployees } = useEmployees({ page, size: 20 })
  const { data: stats } = useEmployeeStatistics()
  const { createEmployee, updateEmployee, deleteEmployee, loading: mutationLoading } = useEmployeeMutations()

  // New hooks for schedules, time entries, vacations
  const { loading: schedulesLoading, fetchByEmployee: fetchSchedules, create: createSchedule } = useSchedules()
  const { loading: timeLoading, fetchByEmployee: fetchTimeEntries, fetchTimeReport } = useTimeEntries()
  const { loading: vacationsLoading, fetchByEmployee: fetchVacations, fetchBalance: fetchVacationBalance, fetchPending: fetchPendingVacations, create: createVacation, approve: approveVacation, reject: rejectVacation } = useVacations()

  // State for new features
  const [activeTab, setActiveTab] = useState("employees")
  const [selectedDateRange, setSelectedDateRange] = useState({ start: "", end: "" })
  const [schedules, setSchedules] = useState<WorkScheduleDto[]>([])
  const [timeEntries, setTimeEntries] = useState<TimeEntryDto[]>([])
  const [timeReport, setTimeReport] = useState<any>(null)
  const [vacations, setVacations] = useState<VacationDto[]>([])
  const [pendingVacations, setPendingVacations] = useState<VacationDto[]>([])
  const [vacationBalance, setVacationBalance] = useState<any>(null)

  // Dialog states for new features
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState(false)
  const [isVacationDialogOpen, setIsVacationDialogOpen] = useState(false)
  const [scheduleFormData, setScheduleFormData] = useState({
    employeeId: 0,
    workDate: "",
    startTime: "08:00",
    endTime: "16:00",
    shiftType: "MORNING" as ShiftType,
    notes: "",
  })
  const [vacationFormData, setVacationFormData] = useState({
    employeeId: 0,
    vacationType: "PAID" as VacationType,
    startDate: "",
    endDate: "",
    reason: "",
  })

  // Use API data if available, otherwise fallback to mock data
  const employees = employeesError ? MOCK_EMPLOYEES : (employeesData?.content || MOCK_EMPLOYEES)
  const useMockData = !!employeesError || !employeesData

  const getStatusColor = (status: EmployeeStatus) => {
    switch (status) {
      case "ACTIVE":
        return "bg-green-100 text-green-800"
      case "ON_VACATION":
        return "bg-yellow-100 text-yellow-800"
      case "ON_SICK_LEAVE":
        return "bg-orange-100 text-orange-800"
      case "INACTIVE":
      case "TERMINATED":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getDepartmentColor = (department: Department | string) => {
    switch (department) {
      case "PRODUCTION":
        return "bg-blue-100 text-blue-800"
      case "SALES":
        return "bg-purple-100 text-purple-800"
      case "DELIVERY":
        return "bg-orange-100 text-orange-800"
      case "MANAGEMENT":
        return "bg-indigo-100 text-indigo-800"
      case "FINANCE":
        return "bg-emerald-100 text-emerald-800"
      case "HR":
        return "bg-pink-100 text-pink-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }
  
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', maximumFractionDigits: 0 }).format(amount)
  }

  const handleCreateEmployee = async () => {
    let result: EmployeeDto | null

    if (selectedEmployee) {
      // Edit mode
      const updateRequest: UpdateEmployeeRequest = {
        fullName: newEmployeeData.fullName,
        position: newEmployeeData.position,
        department: newEmployeeData.department,
        email: newEmployeeData.email,
        phone: newEmployeeData.phone,
        salary: newEmployeeData.salary || undefined,
      }
      result = await updateEmployee(selectedEmployee.id, updateRequest)
    } else {
      // Create mode
      const request: CreateEmployeeRequest = {
        fullName: newEmployeeData.fullName,
        position: newEmployeeData.position,
        department: newEmployeeData.department,
        email: newEmployeeData.email,
        phone: newEmployeeData.phone,
        hireDate: newEmployeeData.hireDate,
        salary: newEmployeeData.salary || undefined,
      }
      result = await createEmployee(request)
    }

    if (result) {
      toast({ title: selectedEmployee ? "Сотрудник обновлён" : "Сотрудник добавлен", description: `${newEmployeeData.fullName} успешно ${selectedEmployee ? 'обновлён' : 'добавлен'}` })
      setIsAddEmployeeOpen(false)
      setSelectedEmployee(null)
      setNewEmployeeData({
        fullName: "",
        position: "",
        department: "PRODUCTION",
        email: "",
        phone: "",
        hireDate: "",
        salary: 0,
      })
      refetchEmployees()
    } else {
      toast({ title: "Ошибка", description: `Не удалось ${selectedEmployee ? 'обновить' : 'добавить'} сотрудника. Проверьте подключение к серверу.`, variant: "destructive" })
    }
  }

  const handleAddEmployee = () => {
    setSelectedEmployee(null)
    setNewEmployeeData({
      fullName: "",
      position: "",
      department: "PRODUCTION",
      email: "",
      phone: "",
      hireDate: "",
      salary: 0,
    })
    setIsAddEmployeeOpen(true)
  }

  const handleFilter = () => {
    setIsFilterOpen(true)
  }

  const handleViewProfile = (employee: EmployeeDto) => {
    alert(`Профиль сотрудника: ${employee.fullName}`)
  }

  const handleEditEmployee = (employee: EmployeeDto) => {
    setSelectedEmployee(employee)
    setNewEmployeeData({
      fullName: employee.fullName,
      position: employee.position,
      department: employee.department,
      email: employee.email,
      phone: employee.phone,
      hireDate: employee.hireDate,
      salary: employee.salary || 0,
    })
    setIsAddEmployeeOpen(true)
  }

  const handleExport = () => {
    alert("Экспорт данных сотрудников начат.")
  }

  const handleDeleteEmployee = async (employee: EmployeeDto) => {
    if (confirm(`Удалить сотрудника "${employee.fullName}"?`)) {
      const success = await deleteEmployee(employee.id)
      if (success) {
        toast({ title: "Сотрудник удалён", description: `"${employee.fullName}" был удалён` })
        refetchEmployees()
      } else {
        toast({ title: "Ошибка", description: "Не удалось удалить сотрудника", variant: "destructive" })
      }
    }
  }

  // Load data when tab changes
  useEffect(() => {
    const loadData = async () => {
      if (activeTab === "schedules" && selectedDateRange.start && selectedDateRange.end) {
        // Load all schedules for date range (simplified)
        const allSchedules: WorkScheduleDto[] = []
        for (const emp of employees.slice(0, 5)) {
          try {
            const empSchedules = await fetchSchedules(emp.id, selectedDateRange.start, selectedDateRange.end)
            allSchedules.push(...empSchedules)
          } catch (e) {
            // Ignore errors for individual employees
          }
        }
        setSchedules(allSchedules)
      } else if (activeTab === "time-tracking" && selectedDateRange.start && selectedDateRange.end) {
        // Load time entries
        const allEntries: TimeEntryDto[] = []
        for (const emp of employees.slice(0, 5)) {
          try {
            const entries = await fetchTimeEntries(emp.id, selectedDateRange.start, selectedDateRange.end)
            allEntries.push(...entries)
          } catch (e) {
            // Ignore errors
          }
        }
        setTimeEntries(allEntries)
      } else if (activeTab === "vacations") {
        // Load pending vacations and some employee vacations
        try {
          const pending = await fetchPendingVacations()
          setPendingVacations(pending)
        } catch (e) {
          setPendingVacations([])
        }

        const allVacations: VacationDto[] = []
        for (const emp of employees.slice(0, 3)) {
          try {
            const empVacations = await fetchVacations(emp.id)
            allVacations.push(...empVacations)
          } catch (e) {
            // Ignore errors
          }
        }
        setVacations(allVacations)
      }
    }

    loadData()
  }, [activeTab, selectedDateRange.start, selectedDateRange.end])

  // Initialize date range on mount
  useEffect(() => {
    const today = new Date()
    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
    setSelectedDateRange({
      start: weekAgo.toISOString().split("T")[0],
      end: today.toISOString().split("T")[0],
    })
  }, [])

  const handleCreateSchedule = async () => {
    if (!scheduleFormData.employeeId || !scheduleFormData.workDate) {
      toast({ title: "Ошибка", description: "Заполните все обязательные поля", variant: "destructive" })
      return
    }

    try {
      const request: CreateWorkScheduleRequest = {
        employeeId: scheduleFormData.employeeId,
        workDate: scheduleFormData.workDate,
        startTime: scheduleFormData.startTime,
        endTime: scheduleFormData.endTime,
        shiftType: scheduleFormData.shiftType,
        notes: scheduleFormData.notes,
      }
      await createSchedule(request)
      toast({ title: "Успех", description: "Смена создана" })
      setIsScheduleDialogOpen(false)
      // Reload schedules
      if (selectedDateRange.start && selectedDateRange.end) {
        const empSchedules = await fetchSchedules(scheduleFormData.employeeId, selectedDateRange.start, selectedDateRange.end)
        setSchedules((prev) => [...prev.filter(s => s.employeeId !== scheduleFormData.employeeId), ...empSchedules])
      }
    } catch (e) {
      toast({ title: "Ошибка", description: "Не удалось создать смену", variant: "destructive" })
    }
  }

  const handleCreateVacation = async () => {
    if (!vacationFormData.employeeId || !vacationFormData.startDate || !vacationFormData.endDate) {
      toast({ title: "Ошибка", description: "Заполните все обязательные поля", variant: "destructive" })
      return
    }

    try {
      const request: CreateVacationRequest = {
        employeeId: vacationFormData.employeeId,
        vacationType: vacationFormData.vacationType,
        startDate: vacationFormData.startDate,
        endDate: vacationFormData.endDate,
        reason: vacationFormData.reason,
      }
      await createVacation(request)
      toast({ title: "Успех", description: "Заявка на отпуск создана" })
      setIsVacationDialogOpen(false)
      // Reload vacations
      const empVacations = await fetchVacations(vacationFormData.employeeId)
      setVacations((prev) => [...prev.filter(v => v.employeeId !== vacationFormData.employeeId), ...empVacations])
    } catch (e) {
      toast({ title: "Ошибка", description: "Не удалось создать заявку", variant: "destructive" })
    }
  }

  const handleApproveVacation = async (id: number) => {
    try {
      const request: ApproveVacationRequest = { approvedBy: 1 } // TODO: Get current user ID
      await approveVacation(id, request)
      toast({ title: "Успех", description: "Отпуск утверждён" })
      const pending = await fetchPendingVacations()
      setPendingVacations(pending)
    } catch (e) {
      toast({ title: "Ошибка", description: "Не удалось утвердить отпуск", variant: "destructive" })
    }
  }

  const handleRejectVacation = async (id: number) => {
    const reason = prompt("Укажите причину отклонения:")
    if (!reason) return

    try {
      const request: RejectVacationRequest = { rejectedBy: 1, reason }
      await rejectVacation(id, request)
      toast({ title: "Успех", description: "Отпуск отклонён" })
      const pending = await fetchPendingVacations()
      setPendingVacations(pending)
    } catch (e) {
      toast({ title: "Ошибка", description: "Не удалось отклонить отпуск", variant: "destructive" })
    }
  }

  return (
    <ProtectedRoute allowedRoles={["ADMIN", "MANAGER"]}>
      <div className="flex min-h-screen bg-background">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col">
          <DashboardHeader />
          <main className="flex-1 overflow-x-hidden px-4 py-4 space-y-4 sm:px-6 sm:py-6 sm:space-y-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-balance">Управление сотрудниками</h1>
                <p className="text-muted-foreground">Кадровый учет, расписание и управление персоналом</p>
              </div>
              <div className="flex gap-2">
                <Button variant="outline" onClick={handleExport}>
                  Экспорт
                </Button>
                <Button className="bg-primary hover:bg-primary/90" onClick={handleAddEmployee}>
                  <Plus className="w-4 h-4 mr-2" />
                  Добавить сотрудника
                </Button>
              </div>
            </div>

            {/* Tabs Navigation */}
            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
              <TabsList className="grid w-full grid-cols-4 lg:w-[600px]">
                <TabsTrigger value="employees">
                  <Users className="w-4 h-4 mr-2" />
                  Сотрудники
                </TabsTrigger>
                <TabsTrigger value="schedules">
                  <CalendarDays className="w-4 h-4 mr-2" />
                  Расписание
                </TabsTrigger>
                <TabsTrigger value="time-tracking">
                  <Timer className="w-4 h-4 mr-2" />
                  Учёт времени
                </TabsTrigger>
                <TabsTrigger value="vacations">
                  <Briefcase className="w-4 h-4 mr-2" />
                  Отпуска
                </TabsTrigger>
              </TabsList>

              <TabsContent value="employees" className="mt-6 space-y-6">
                {/* Статистика и список сотрудников внутри вкладки */}
            {useMockData && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-3 flex items-center justify-between">
                <span className="text-yellow-800 text-sm">⚠️ API недоступен. Отображаются демо-данные.</span>
                <Button variant="outline" size="sm" onClick={() => refetchEmployees()}>
                  <RefreshCw className="w-4 h-4 mr-2" />
                  Повторить
                </Button>
              </div>
            )}

            {/* Статистика сотрудников */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Всего сотрудников</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{stats?.totalEmployees ?? employees.length}</div>
                  <p className="text-xs text-muted-foreground">Всего в штате</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Активных</CardTitle>
                  <UserCheck className="h-4 w-4 text-green-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-green-600">
                    {stats?.activeEmployees ?? employees.filter(e => e.status === 'ACTIVE').length}
                  </div>
                  <p className="text-xs text-muted-foreground">На рабочих местах</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">В отпуске</CardTitle>
                  <Calendar className="h-4 w-4 text-yellow-500" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-yellow-600">
                    {stats?.onVacation ?? employees.filter(e => e.status === 'ON_VACATION').length}
                  </div>
                  <p className="text-xs text-muted-foreground">Временно отсутствуют</p>
                </CardContent>
              </Card>
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Фонд оплаты</CardTitle>
                  <Clock className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatCurrency(employees.reduce((sum, e) => sum + (e.salary || 0), 0))}
                  </div>
                  <p className="text-xs text-muted-foreground">В месяц</p>
                </CardContent>
              </Card>
            </div>

            {/* Список сотрудников */}
            <Card>
              <CardHeader>
                <CardTitle>Список сотрудников</CardTitle>
                <CardDescription>Управление персоналом и их данными</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4 mb-6">
                  <div className="relative flex-1">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                    <Input placeholder="Поиск по имени, должности или отделу..." className="pl-10" />
                  </div>
                  <Button variant="outline" onClick={handleFilter}>
                    <Filter className="w-4 h-4 mr-2" />
                    Фильтры
                  </Button>
                </div>

                {/* Таблица сотрудников */}
                <div className="rounded-md border">
                  <div className="overflow-x-auto">
                    <table className="w-full">
                      <thead>
                        <tr className="border-b bg-muted/50">
                          <th className="h-12 px-4 text-left align-middle font-medium">Сотрудник</th>
                          <th className="h-12 px-4 text-left align-middle font-medium">Должность</th>
                          <th className="h-12 px-4 text-left align-middle font-medium">Отдел</th>
                          <th className="h-12 px-4 text-left align-middle font-medium">Контакты</th>
                          <th className="h-12 px-4 text-left align-middle font-medium">Статус</th>
                          <th className="h-12 px-4 text-left align-middle font-medium">Зарплата</th>
                          <th className="h-12 px-4 text-left align-middle font-medium">Действия</th>
                        </tr>
                      </thead>
                      <tbody>
                        {employeesLoading ? (
                          <tr>
                            <td colSpan={7} className="p-8 text-center">
                              <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                              <p className="mt-2 text-muted-foreground">Загрузка сотрудников...</p>
                            </td>
                          </tr>
                        ) : employees.filter(emp => {
                          if (searchQuery && !emp.fullName.toLowerCase().includes(searchQuery.toLowerCase()) && !emp.position.toLowerCase().includes(searchQuery.toLowerCase())) return false
                          if (filterDept !== "all" && emp.department.toLowerCase() !== filterDept) return false
                          if (filterStatus !== "all") {
                            const statusMap: Record<string, string> = { active: "ACTIVE", vacation: "ON_VACATION", inactive: "INACTIVE" }
                            if (emp.status !== statusMap[filterStatus]) return false
                          }
                          if (filterSalaryFrom && (emp.salary || 0) < Number(filterSalaryFrom)) return false
                          if (filterSalaryTo && (emp.salary || 0) > Number(filterSalaryTo)) return false
                          return true
                        }).map((employee) => (
                          <tr key={employee.id} className="border-b hover:bg-muted/50">
                            <td className="p-4">
                              <div className="flex items-center gap-3">
                                <Avatar className="h-10 w-10">
                                  <AvatarImage src={"/placeholder.svg"} alt={employee.fullName} />
                                  <AvatarFallback>
                                    {employee.fullName
                                      .split(" ")
                                      .map((n) => n[0])
                                      .join("")}
                                  </AvatarFallback>
                                </Avatar>
                                <div>
                                  <div className="font-medium">{employee.fullName}</div>
                                  <div className="text-sm text-muted-foreground">
                                    С {new Date(employee.hireDate).toLocaleDateString("ru-RU")}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="p-4 font-medium">{employee.position}</td>
                            <td className="p-4">
                              <Badge className={getDepartmentColor(employee.department)}>
                                {DEPARTMENT_LABELS[employee.department as Department] || employee.department}
                              </Badge>
                            </td>
                            <td className="p-4">
                              <div className="text-sm">
                                <div>{employee.email}</div>
                                <div className="text-muted-foreground">{employee.phone}</div>
                              </div>
                            </td>
                            <td className="p-4">
                              <Badge className={getStatusColor(employee.status as EmployeeStatus)}>
                                {STATUS_LABELS[employee.status as EmployeeStatus] || employee.status}
                              </Badge>
                            </td>
                            <td className="p-4 font-medium">{formatCurrency(employee.salary || 0)}</td>
                            <td className="p-4">
                              <div className="flex gap-2">
                                <Button variant="ghost" size="sm" onClick={() => handleEditEmployee(employee)}>
                                  Изменить
                                </Button>
                                <Button variant="ghost" size="sm" className="text-red-500 hover:text-red-700" onClick={() => handleDeleteEmployee(employee)}>
                                  Удалить
                                </Button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </CardContent>
            </Card>
              </TabsContent>

              <TabsContent value="schedules" className="mt-6 space-y-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>Расписание смен</CardTitle>
                      <CardDescription>Управление рабочими сменами сотрудников</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <div className="flex gap-2">
                        <Input type="date" value={selectedDateRange.start} onChange={(e) => setSelectedDateRange(prev => ({ ...prev, start: e.target.value }))} className="w-32" />
                        <Input type="date" value={selectedDateRange.end} onChange={(e) => setSelectedDateRange(prev => ({ ...prev, end: e.target.value }))} className="w-32" />
                      </div>
                      <Button onClick={() => setIsScheduleDialogOpen(true)}>
                        <Plus className="w-4 h-4 mr-2" />
                        Назначить смену
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent>
                    {schedulesLoading ? (
                      <div className="p-8 text-center">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                        <p className="mt-2 text-muted-foreground">Загрузка расписания...</p>
                      </div>
                    ) : schedules.length === 0 ? (
                      <div className="p-8 text-center text-muted-foreground">
                        <Calendar className="h-12 w-12 mx-auto mb-4 text-muted" />
                        <p>Нет назначенных смен на выбранный период</p>
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Сотрудник</TableHead>
                            <TableHead>Дата</TableHead>
                            <TableHead>Смена</TableHead>
                            <TableHead>Время</TableHead>
                            <TableHead>Примечания</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {schedules.sort((a, b) => new Date(a.workDate).getTime() - new Date(b.workDate).getTime()).map((schedule) => (
                            <TableRow key={schedule.id}>
                              <TableCell className="font-medium">{schedule.employeeName}</TableCell>
                              <TableCell>{new Date(schedule.workDate).toLocaleDateString("ru-RU")}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{SHIFT_TYPE_LABELS[schedule.shiftType]}</Badge>
                              </TableCell>
                              <TableCell>{schedule.startTime} - {schedule.endTime}</TableCell>
                              <TableCell className="text-muted-foreground">{schedule.notes || "—"}</TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="time-tracking" className="mt-6 space-y-6">
                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>Учёт рабочего времени</CardTitle>
                      <CardDescription>Отметки прихода/ухода и статистика</CardDescription>
                    </div>
                    <div className="flex gap-2">
                      <Input type="date" value={selectedDateRange.start} onChange={(e) => setSelectedDateRange(prev => ({ ...prev, start: e.target.value }))} className="w-32" />
                      <Input type="date" value={selectedDateRange.end} onChange={(e) => setSelectedDateRange(prev => ({ ...prev, end: e.target.value }))} className="w-32" />
                    </div>
                  </CardHeader>
                  <CardContent>
                    {timeLoading ? (
                      <div className="p-8 text-center">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                        <p className="mt-2 text-muted-foreground">Загрузка данных...</p>
                      </div>
                    ) : timeEntries.length === 0 ? (
                      <div className="p-8 text-center text-muted-foreground">
                        <Clock className="h-12 w-12 mx-auto mb-4 text-muted" />
                        <p>Нет записей учёта времени на выбранный период</p>
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Сотрудник</TableHead>
                            <TableHead>Дата</TableHead>
                            <TableHead>Приход</TableHead>
                            <TableHead>Уход</TableHead>
                            <TableHead>Часов</TableHead>
                            <TableHead>Сверхурочные</TableHead>
                            <TableHead>Статус</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {timeEntries.sort((a, b) => new Date(b.workDate).getTime() - new Date(a.workDate).getTime()).map((entry) => (
                            <TableRow key={entry.id}>
                              <TableCell className="font-medium">{entry.employeeName}</TableCell>
                              <TableCell>{new Date(entry.workDate).toLocaleDateString("ru-RU")}</TableCell>
                              <TableCell>{entry.clockIn || "—"}</TableCell>
                              <TableCell>{entry.clockOut || "—"}</TableCell>
                              <TableCell>{entry.hoursWorked?.toFixed(2) || "—"}</TableCell>
                              <TableCell>{entry.overtimeHours ? entry.overtimeHours.toFixed(2) : "—"}</TableCell>
                              <TableCell>
                                {entry.isLate ? (
                                  <Badge variant="destructive">Опоздание ({entry.lateMinutes} мин)</Badge>
                                ) : (
                                  <Badge variant="default">Вовремя</Badge>
                                )}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="vacations" className="mt-6 space-y-6">
                {/* Pending Vacations */}
                {pendingVacations.length > 0 && (
                  <Card className="border-yellow-200 bg-yellow-50/50">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-yellow-600" />
                        Заявки на согласовании ({pendingVacations.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Сотрудник</TableHead>
                            <TableHead>Тип</TableHead>
                            <TableHead>Период</TableHead>
                            <TableHead>Дней</TableHead>
                            <TableHead>Причина</TableHead>
                            <TableHead>Действия</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {pendingVacations.map((vacation) => (
                            <TableRow key={vacation.id}>
                              <TableCell className="font-medium">{vacation.employeeName}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{VACATION_TYPE_LABELS[vacation.vacationType]}</Badge>
                              </TableCell>
                              <TableCell>
                                {new Date(vacation.startDate).toLocaleDateString("ru-RU")} — {new Date(vacation.endDate).toLocaleDateString("ru-RU")}
                              </TableCell>
                              <TableCell>{vacation.totalDays}</TableCell>
                              <TableCell className="max-w-xs truncate">{vacation.reason || "—"}</TableCell>
                              <TableCell>
                                <div className="flex gap-2">
                                  <Button size="sm" variant="default" onClick={() => handleApproveVacation(vacation.id)}>Утвердить</Button>
                                  <Button size="sm" variant="outline" onClick={() => handleRejectVacation(vacation.id)}>Отклонить</Button>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                )}

                <Card>
                  <CardHeader className="flex flex-row items-center justify-between">
                    <div>
                      <CardTitle>Все отпуска</CardTitle>
                      <CardDescription>История отпусков и заявок</CardDescription>
                    </div>
                    <Button onClick={() => setIsVacationDialogOpen(true)}>
                      <Plus className="w-4 h-4 mr-2" />
                      Подать заявку
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {vacationsLoading ? (
                      <div className="p-8 text-center">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-muted-foreground" />
                        <p className="mt-2 text-muted-foreground">Загрузка отпусков...</p>
                      </div>
                    ) : vacations.length === 0 ? (
                      <div className="p-8 text-center text-muted-foreground">
                        <Briefcase className="h-12 w-12 mx-auto mb-4 text-muted" />
                        <p>Нет данных об отпусках</p>
                      </div>
                    ) : (
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Сотрудник</TableHead>
                            <TableHead>Тип</TableHead>
                            <TableHead>Период</TableHead>
                            <TableHead>Дней</TableHead>
                            <TableHead>Статус</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {vacations.sort((a, b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime()).map((vacation) => (
                            <TableRow key={vacation.id}>
                              <TableCell className="font-medium">{vacation.employeeName}</TableCell>
                              <TableCell>
                                <Badge variant="outline">{VACATION_TYPE_LABELS[vacation.vacationType]}</Badge>
                              </TableCell>
                              <TableCell>
                                {new Date(vacation.startDate).toLocaleDateString("ru-RU")} — {new Date(vacation.endDate).toLocaleDateString("ru-RU")}
                              </TableCell>
                              <TableCell>{vacation.totalDays}</TableCell>
                              <TableCell>
                                <Badge className={
                                  vacation.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                                  vacation.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                                  vacation.status === 'REJECTED' ? 'bg-red-100 text-red-800' :
                                  'bg-gray-100 text-gray-800'
                                }>
                                  {VACATION_STATUS_LABELS[vacation.status]}
                                </Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </main>
        </div>
      </div>

      {/* Модальные окна для добавления сотрудника и фильтров */}
      <Dialog open={isAddEmployeeOpen} onOpenChange={(open) => {
        setIsAddEmployeeOpen(open)
        if (!open) setSelectedEmployee(null)
      }}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{selectedEmployee ? "Редактировать сотрудника" : "Добавить нового сотрудника"}</DialogTitle>
            <DialogDescription>{selectedEmployee ? "Измените данные сотрудника" : "Заполните информацию о новом сотруднике"}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="name">Полное имя</Label>
                <Input 
                  id="name" 
                  placeholder="Иван Иванов"
                  value={newEmployeeData.fullName}
                  onChange={(e) => setNewEmployeeData(prev => ({ ...prev, fullName: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="position">Должность</Label>
                <Input 
                  id="position" 
                  placeholder="Флорист"
                  value={newEmployeeData.position}
                  onChange={(e) => setNewEmployeeData(prev => ({ ...prev, position: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="department">Отдел</Label>
                <Select 
                  value={newEmployeeData.department}
                  onValueChange={(value) => setNewEmployeeData(prev => ({ ...prev, department: value as Department }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Выберите отдел" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PRODUCTION">Производство</SelectItem>
                    <SelectItem value="SALES">Продажи</SelectItem>
                    <SelectItem value="DELIVERY">Доставка</SelectItem>
                    <SelectItem value="MANAGEMENT">Управление</SelectItem>
                    <SelectItem value="FINANCE">Финансы</SelectItem>
                    <SelectItem value="HR">HR</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="salary">Зарплата</Label>
                <Input 
                  id="salary" 
                  type="number" 
                  placeholder="45000"
                  value={newEmployeeData.salary || ''}
                  onChange={(e) => setNewEmployeeData(prev => ({ ...prev, salary: parseInt(e.target.value) || 0 }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="ivan@company.com"
                  value={newEmployeeData.email}
                  onChange={(e) => setNewEmployeeData(prev => ({ ...prev, email: e.target.value }))}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Телефон</Label>
                <Input 
                  id="phone" 
                  placeholder="+7 (999) 123-45-67"
                  value={newEmployeeData.phone}
                  onChange={(e) => setNewEmployeeData(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="startDate">Дата начала работы</Label>
              <Input 
                id="startDate" 
                type="date"
                value={newEmployeeData.hireDate}
                onChange={(e) => setNewEmployeeData(prev => ({ ...prev, hireDate: e.target.value }))}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsAddEmployeeOpen(false)}>
              Отмена
            </Button>
            <Button onClick={handleCreateEmployee} disabled={mutationLoading}>
              {mutationLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              {selectedEmployee ? "Сохранить" : "Добавить сотрудника"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isFilterOpen} onOpenChange={setIsFilterOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Фильтры сотрудников</DialogTitle>
            <DialogDescription>Настройте фильтры для поиска сотрудников</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Отдел</Label>
              <Select value={filterDept} onValueChange={setFilterDept}>
                <SelectTrigger>
                  <SelectValue placeholder="Все отделы" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все отделы</SelectItem>
                  <SelectItem value="production">Производство</SelectItem>
                  <SelectItem value="sales">Продажи</SelectItem>
                  <SelectItem value="delivery">Доставка</SelectItem>
                  <SelectItem value="management">Управление</SelectItem>
                  <SelectItem value="finance">Финансы</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Статус</Label>
              <Select value={filterStatus} onValueChange={setFilterStatus}>
                <SelectTrigger>
                  <SelectValue placeholder="Все статусы" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Все статусы</SelectItem>
                  <SelectItem value="active">Активен</SelectItem>
                  <SelectItem value="vacation">В отпуске</SelectItem>
                  <SelectItem value="inactive">Неактивен</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Зарплата от</Label>
                <Input type="number" placeholder="30000" value={filterSalaryFrom} onChange={(e) => setFilterSalaryFrom(e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>Зарплата до</Label>
                <Input type="number" placeholder="100000" value={filterSalaryTo} onChange={(e) => setFilterSalaryTo(e.target.value)} />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setFilterDept("all"); setFilterStatus("all"); setFilterSalaryFrom(""); setFilterSalaryTo(""); setIsFilterOpen(false) }}>
              Сбросить
            </Button>
            <Button onClick={() => setIsFilterOpen(false)}>
              Применить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog for creating work schedule */}
      <Dialog open={isScheduleDialogOpen} onOpenChange={setIsScheduleDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Назначить смену</DialogTitle>
            <DialogDescription>Заполните информацию о рабочей смене</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Сотрудник</Label>
              <Select value={scheduleFormData.employeeId.toString()} onValueChange={(value) => setScheduleFormData(prev => ({ ...prev, employeeId: parseInt(value) }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите сотрудника" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id.toString()}>{emp.fullName} — {emp.position}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Дата смены</Label>
              <Input type="date" value={scheduleFormData.workDate} onChange={(e) => setScheduleFormData(prev => ({ ...prev, workDate: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>Тип смены</Label>
              <Select value={scheduleFormData.shiftType} onValueChange={(value) => setScheduleFormData(prev => ({ ...prev, shiftType: value as ShiftType }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите тип смены" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="MORNING">Утренняя (08:00-16:00)</SelectItem>
                  <SelectItem value="DAY">Дневная (12:00-20:00)</SelectItem>
                  <SelectItem value="EVENING">Вечерняя (16:00-00:00)</SelectItem>
                  <SelectItem value="NIGHT">Ночная (00:00-08:00)</SelectItem>
                  <SelectItem value="FULL_DAY">Полный день (08:00-20:00)</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Начало</Label>
                <Input type="time" value={scheduleFormData.startTime} onChange={(e) => setScheduleFormData(prev => ({ ...prev, startTime: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Окончание</Label>
                <Input type="time" value={scheduleFormData.endTime} onChange={(e) => setScheduleFormData(prev => ({ ...prev, endTime: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Примечания</Label>
              <Input placeholder="Дополнительная информация" value={scheduleFormData.notes} onChange={(e) => setScheduleFormData(prev => ({ ...prev, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsScheduleDialogOpen(false)}>Отмена</Button>
            <Button onClick={handleCreateSchedule} disabled={schedulesLoading}>
              {schedulesLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Назначить
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog for creating vacation request */}
      <Dialog open={isVacationDialogOpen} onOpenChange={setIsVacationDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Заявка на отпуск</DialogTitle>
            <DialogDescription>Заполните информацию об отпуске</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label>Сотрудник</Label>
              <Select value={vacationFormData.employeeId.toString()} onValueChange={(value) => setVacationFormData(prev => ({ ...prev, employeeId: parseInt(value) }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите сотрудника" />
                </SelectTrigger>
                <SelectContent>
                  {employees.map((emp) => (
                    <SelectItem key={emp.id} value={emp.id.toString()}>{emp.fullName} — {emp.position}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>Тип отпуска</Label>
              <Select value={vacationFormData.vacationType} onValueChange={(value) => setVacationFormData(prev => ({ ...prev, vacationType: value as VacationType }))}>
                <SelectTrigger>
                  <SelectValue placeholder="Выберите тип отпуска" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PAID">Оплачиваемый отпуск</SelectItem>
                  <SelectItem value="UNPAID">Отпуск без сохранения ЗП</SelectItem>
                  <SelectItem value="SICK">Больничный</SelectItem>
                  <SelectItem value="MATERNITY">Декретный отпуск</SelectItem>
                  <SelectItem value="STUDY">Учебный отпуск</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Дата начала</Label>
                <Input type="date" value={vacationFormData.startDate} onChange={(e) => setVacationFormData(prev => ({ ...prev, startDate: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label>Дата окончания</Label>
                <Input type="date" value={vacationFormData.endDate} onChange={(e) => setVacationFormData(prev => ({ ...prev, endDate: e.target.value }))} />
              </div>
            </div>
            <div className="space-y-2">
              <Label>Причина / Примечания</Label>
              <Input placeholder="Причина отпуска" value={vacationFormData.reason} onChange={(e) => setVacationFormData(prev => ({ ...prev, reason: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsVacationDialogOpen(false)}>Отмена</Button>
            <Button onClick={handleCreateVacation} disabled={vacationsLoading}>
              {vacationsLoading && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
              Подать заявку
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </ProtectedRoute>
  )
}
