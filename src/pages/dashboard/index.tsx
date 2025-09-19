import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Header } from "@/components/layout/header";
import { Main } from "@/components/layout/main";
import { ProfileDropdown } from "@/components/profile-dropdown";
import { Search } from "@/components/search";
import { ThemeSwitch } from "@/components/theme-switch";
import { useAuth } from "@/stores/authStore";
import { usePatients } from "@/lib/api/hooks/usePatients";
import { useAppointments } from "@/lib/api/hooks/useAppointments";
import { useUserAuditLogs } from "@/hooks/use-api";
import { useRoleAccess } from "@/components/auth/protected-route";
import {
  Users,
  Calendar,
  Activity,
  Stethoscope,
  Shield,
  TrendingUp,
  Clock,
  AlertTriangle,
  CheckCircle,
  UserPlus,
  CalendarPlus,
  BarChart3,
  PieChart,
  ArrowUpRight,
  Eye,
  UserCheck,
  Heart,
  FileHeart,
  CalendarCheck,
} from "lucide-react";

// Admin Dashboard Component
function AdminDashboard() {
  // const auth = useAuth();
  // const user = auth.user;

  // Fetch data from APIs
  const { data: patientsResponse } = usePatients();
  const { data: appointmentsResponse } = useAppointments();

  // Fetch recent audit logs for system activity
  const { data: auditLogsResponse } = useUserAuditLogs({
    page: 1,
    size: 50,
    date_from: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)
      .toISOString()
      .split("T")[0], // Past week
  });

  const patients = patientsResponse?.items || [];
  const appointments = appointmentsResponse?.items || [];
  const auditLogs = auditLogsResponse?.items || [];

  // Calculate comprehensive dashboard stats
  const totalPatients = patients.length;
  const totalAppointments = appointments.length;
  const upcomingAppointments = appointments.filter(
    (apt) =>
      apt.status === "scheduled" && new Date(apt.appointmentTime) >= new Date()
  ).length;
  const completedAppointments = appointments.filter(
    (apt) => apt.status === "completed"
  ).length;
  const cancelledAppointments = appointments.filter(
    (apt) => apt.status === "cancelled"
  ).length;
  const todayAppointments = appointments.filter(
    (apt) =>
      new Date(apt.appointmentTime).toDateString() === new Date().toDateString()
  ).length;

  // Calculate growth percentages (mock data for demo)
  const patientGrowth = 12.5;
  const appointmentGrowth = 8.3;
  const completionRate =
    totalAppointments > 0
      ? (completedAppointments / totalAppointments) * 100
      : 0;
  const systemActivity = auditLogs.length;

  // Get appointment type distribution
  const appointmentTypes = appointments.reduce(
    (acc, apt) => {
      acc[apt.appointmentType] = (acc[apt.appointmentType] || 0) + 1;
      return acc;
    },
    {} as Record<string, number>
  );

  // Get recent activity
  const getRecentActivity = () => {
    return appointments
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      )
      .slice(0, 6);
  };

  const getPatientName = (patientId: string) => {
    const patient = patients.find((p) => p.id === patientId);
    return patient
      ? `${patient.firstName} ${patient.lastName}`
      : "Unknown Patient";
  };

  const formatDateTime = (dateTimeString: string) => {
    return new Date(dateTimeString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "text-green-600 bg-green-100";
      case "scheduled":
        return "text-blue-600 bg-blue-100";
      case "cancelled":
        return "text-red-600 bg-red-100";
      case "no-show":
        return "text-orange-600 bg-orange-100";
      default:
        return "text-gray-600 bg-gray-100";
    }
  };

  return (
    <>
      <Header>
        <Search />
        <div className="ml-auto flex items-center space-x-4">
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <div className="space-y-8">
          {/* Header Section */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Welcome Admin
              </h1>
              <p className="text-muted-foreground text-lg">
                Here's
                what's happening in your healthcare system.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant="outline" className="px-3 py-1">
                <Activity className="w-4 h-4 mr-2" />
                System Online
              </Badge>
            </div>
          </div>

          {/* Key Performance Metrics */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Patients
                </CardTitle>
                <Users className="h-5 w-5 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {totalPatients.toLocaleString()}
                </div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <ArrowUpRight className="h-4 w-4 text-green-600 mr-1" />
                  <span className="text-green-600">+{patientGrowth}%</span>
                  <span className="ml-1">from last month</span>
                </div>
                <Progress value={75} className="mt-3 h-2" />
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Appointments
                </CardTitle>
                <Calendar className="h-5 w-5 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {totalAppointments.toLocaleString()}
                </div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <ArrowUpRight className="h-4 w-4 text-green-600 mr-1" />
                  <span className="text-green-600">+{appointmentGrowth}%</span>
                  <span className="ml-1">from last month</span>
                </div>
                <Progress value={completionRate} className="mt-3 h-2" />
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Completion Rate
                </CardTitle>
                <CheckCircle className="h-5 w-5 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {completionRate.toFixed(1)}%
                </div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <ArrowUpRight className="h-4 w-4 text-green-600 mr-1" />
                  <span className="text-green-600">+2.1%</span>
                  <span className="ml-1">from last month</span>
                </div>
                <Progress value={completionRate} className="mt-3 h-2" />
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  System Activity
                </CardTitle>
                <Activity className="h-5 w-5 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {systemActivity.toLocaleString()}
                </div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <ArrowUpRight className="h-4 w-4 text-green-600 mr-1" />
                  <span className="text-green-600">+5.2%</span>
                  <span className="ml-1">this week</span>
                </div>
                <Progress value={65} className="mt-3 h-2" />
              </CardContent>
            </Card>
          </div>

          {/* Charts and Analytics Section */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-2">
            <Card className="lg:col-span-1">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Appointment Statistics
                </CardTitle>
                <CardDescription>
                  Overview of appointment types and status distribution
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  {/* Appointment Status Breakdown */}
                  <div>
                    <h4 className="text-sm font-medium mb-3">
                      Status Distribution
                    </h4>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-green-600" />
                          <span className="text-sm">Completed</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <Progress
                            value={
                              (completedAppointments / totalAppointments) * 100
                            }
                            className="w-20 h-2"
                          />
                          <span className="text-sm font-medium w-12">
                            {completedAppointments}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4 text-blue-600" />
                          <span className="text-sm">Scheduled</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <Progress
                            value={
                              (upcomingAppointments / totalAppointments) * 100
                            }
                            className="w-20 h-2"
                          />
                          <span className="text-sm font-medium w-12">
                            {upcomingAppointments}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <AlertTriangle className="h-4 w-4 text-red-600" />
                          <span className="text-sm">Cancelled</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <Progress
                            value={
                              (cancelledAppointments / totalAppointments) * 100
                            }
                            className="w-20 h-2"
                          />
                          <span className="text-sm font-medium w-12">
                            {cancelledAppointments}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Appointment Types */}
                  <div>
                    <h4 className="text-sm font-medium mb-3">
                      Appointment Types
                    </h4>
                    <div className="space-y-3">
                      {Object.entries(appointmentTypes).map(([type, count]) => (
                        <div
                          key={type}
                          className="flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <Stethoscope className="h-4 w-4 text-purple-600" />
                            <span className="text-sm capitalize">{type}</span>
                          </div>
                          <div className="flex items-center gap-3">
                            <Progress
                              value={(count / totalAppointments) * 100}
                              className="w-20 h-2"
                            />
                            <span className="text-sm font-medium w-12">
                              {count}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <PieChart className="h-5 w-5" />
                  Today's Overview
                </CardTitle>
                <CardDescription>
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-6">
                  <div className="text-center">
                    <div className="text-4xl font-bold text-blue-600 mb-2">
                      {todayAppointments}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Appointments Today
                    </p>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between p-3 rounded-lg border">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-blue-500" />
                        <span className="text-sm">Scheduled</span>
                      </div>
                      <Badge variant="secondary">
                        {
                          appointments.filter(
                            (apt) =>
                              new Date(apt.appointmentTime).toDateString() ===
                                new Date().toDateString() &&
                              apt.status === "scheduled"
                          ).length
                        }
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg border">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="h-4 w-4 text-green-500" />
                        <span className="text-sm">Completed</span>
                      </div>
                      <Badge variant="secondary">
                        {
                          appointments.filter(
                            (apt) =>
                              new Date(apt.appointmentTime).toDateString() ===
                                new Date().toDateString() &&
                              apt.status === "completed"
                          ).length
                        }
                      </Badge>
                    </div>

                    <div className="flex items-center justify-between p-3 rounded-lg border">
                      <div className="flex items-center gap-2">
                        <AlertTriangle className="h-4 w-4 text-red-500" />
                        <span className="text-sm">Cancelled</span>
                      </div>
                      <Badge variant="secondary">
                        {
                          appointments.filter(
                            (apt) =>
                              new Date(apt.appointmentTime).toDateString() ===
                                new Date().toDateString() &&
                              apt.status === "cancelled"
                          ).length
                        }
                      </Badge>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Activity and Quick Actions */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Recent Activity
                </CardTitle>
                <CardDescription>
                  Latest appointments and system updates
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {getRecentActivity().map((appointment) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between p-3 rounded-lg border"
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium text-sm">
                            {getPatientName(appointment.patientId)}
                          </span>
                          <Badge
                            className={`text-xs ${getStatusColor(appointment.status)}`}
                          >
                            {appointment.status}
                          </Badge>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {appointment.appointmentType} •{" "}
                          {formatDateTime(appointment.appointmentTime)}
                        </div>
                      </div>
                      <Eye className="h-4 w-4 text-muted-foreground" />
                    </div>
                  ))}
                  {appointments.length === 0 && (
                    <div className="text-center py-6">
                      <Activity className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">
                        No recent activity
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
                <CardDescription>
                  Common administrative tasks and shortcuts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  <Link to="/patients/add" className="w-full">
                    <Button className="w-full justify-start" variant="outline">
                      <UserPlus className="h-4 w-4 mr-2" />
                      Add New Patient
                    </Button>
                  </Link>
                  <Link to="/appointments/add" className="w-full">
                    <Button className="w-full justify-start" variant="outline">
                      <CalendarPlus className="h-4 w-4 mr-2" />
                      Schedule Appointment
                    </Button>
                  </Link>
                  <Link to="/users" className="w-full">
                    <Button className="w-full justify-start" variant="outline">
                      <UserCheck className="h-4 w-4 mr-2" />
                      Manage Staff
                    </Button>
                  </Link>
                  <Link to="/audit-logs" className="w-full">
                    <Button className="w-full justify-start" variant="outline">
                      <Shield className="h-4 w-4 mr-2" />
                      View Audit Logs
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Main>
    </>
  );
}

// Doctor Dashboard Component
function DoctorDashboard() {
  const auth = useAuth();
  const user = auth.user;

  // Fetch data specific to the doctor
  const { data: appointmentsResponse } = useAppointments();
  const { data: patientsResponse } = usePatients();

  // Filter appointments for the logged-in doctor
  const appointments = (appointmentsResponse?.items || []).filter(
    (apt) => apt.doctorId === user?.id
  );
  const allPatients = patientsResponse?.items || [];

  // Get unique patients for this doctor
  const doctorPatients = allPatients.filter((patient) =>
    appointments.some((apt) => apt.patientId === patient.id)
  );

  // Calculate doctor-specific statistics
  const todayAppointments = appointments.filter(
    (apt) =>
      new Date(apt.appointmentTime).toDateString() === new Date().toDateString()
  );

  const upcomingAppointments = appointments.filter(
    (apt) =>
      apt.status === "scheduled" && new Date(apt.appointmentTime) >= new Date()
  );

  const completedToday = todayAppointments.filter(
    (apt) => apt.status === "completed"
  );
  const totalPatients = doctorPatients.length;
  const totalAppointments = appointments.length;

  // Get recent appointments
  const recentAppointments = appointments
    .sort(
      (a, b) =>
        new Date(b.appointmentTime).getTime() -
        new Date(a.appointmentTime).getTime()
    )
    .slice(0, 5);

  const getPatientName = (patientId: string) => {
    const patient = allPatients.find((p) => p.id === patientId);
    return patient
      ? `${patient.firstName} ${patient.lastName}`
      : "Unknown Patient";
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <>
      <Header>
        <Search />
        <div className="ml-auto flex items-center space-x-4">
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <div className="space-y-8">
          {/* Header Section */}
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold tracking-tight">
                Welcome Doctor 
              </h2>
              <p className="text-muted-foreground mt-1">
                Good{" "}
                {new Date().getHours() < 12
                  ? "morning"
                  : new Date().getHours() < 18
                    ? "afternoon"
                    : "evening"}
                , Dr.{user?.first_name} {user?.last_name}! Here's your practice overview.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant="outline" className="px-3 py-1">
                <Stethoscope className="w-4 h-4 mr-2" />
                {
                  appointments.filter((apt) => apt.status === "scheduled")
                    .length
                }{" "}
                Upcoming
              </Badge>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Today's Appointments
                </CardTitle>
                <Calendar className="h-5 w-5 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {todayAppointments.length}
                </div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <CheckCircle className="h-4 w-4 text-green-600 mr-1" />
                  <span className="text-green-600">
                    {completedToday.length} completed
                  </span>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  My Patients
                </CardTitle>
                <Users className="h-5 w-5 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{totalPatients}</div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <Heart className="h-4 w-4 text-red-600 mr-1" />
                  <span>Active patients</span>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Upcoming</CardTitle>
                <Clock className="h-5 w-5 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {upcomingAppointments.length}
                </div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <CalendarCheck className="h-4 w-4 text-blue-600 mr-1" />
                  <span>Scheduled visits</span>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Appointments
                </CardTitle>
                <Activity className="h-5 w-5 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{totalAppointments}</div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
                  <span>All time</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Today's Schedule and Quick Actions */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Today's Schedule
                </CardTitle>
                <CardDescription>
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {todayAppointments.length > 0 ? (
                    todayAppointments.map((appointment) => (
                      <div
                        key={appointment.id}
                        className="flex items-center justify-between p-3 rounded-lg border"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">
                              {getPatientName(appointment.patientId)}
                            </span>
                            <Badge
                              className={`text-xs ${getStatusColor(appointment.status)}`}
                            >
                              {appointment.status}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(
                              appointment.appointmentTime
                            ).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            • {appointment.appointmentType}
                          </div>
                        </div>
                        <Link to={`/appointments/${appointment.id}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6">
                      <CalendarCheck className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">
                        No appointments today
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Quick Actions
                </CardTitle>
                <CardDescription>Common tasks and shortcuts</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  <Link to="/appointments/add" className="w-full">
                    <Button className="w-full justify-start" variant="outline">
                      <CalendarPlus className="h-4 w-4 mr-2" />
                      Schedule Appointment
                    </Button>
                  </Link>
                  <Link to="/patients/add" className="w-full">
                    <Button className="w-full justify-start" variant="outline">
                      <UserPlus className="h-4 w-4 mr-2" />
                      Add New Patient
                    </Button>
                  </Link>
                  <Link to="/appointments" className="w-full">
                    <Button className="w-full justify-start" variant="outline">
                      <Calendar className="h-4 w-4 mr-2" />
                      View All Appointments
                    </Button>
                  </Link>
                  <Link to="/patients" className="w-full">
                    <Button className="w-full justify-start" variant="outline">
                      <Users className="h-4 w-4 mr-2" />
                      My Patients
                    </Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Appointments */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Activity className="h-5 w-5" />
                Recent Appointments
              </CardTitle>
              <CardDescription>Your latest patient visits</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {recentAppointments.length > 0 ? (
                  recentAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between p-4 rounded-lg border"
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {getPatientName(appointment.patientId)}
                          </span>
                          <Badge
                            className={`text-xs ${getStatusColor(appointment.status)}`}
                          >
                            {appointment.status}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {appointment.appointmentType} •{" "}
                          {new Date(
                            appointment.appointmentTime
                          ).toLocaleDateString()}
                        </div>
                        {appointment.reason && (
                          <div className="text-sm text-muted-foreground">
                            Reason: {appointment.reason}
                          </div>
                        )}
                      </div>
                      <Link to={`/appointments/${appointment.id}`}>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6">
                    <Activity className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      No recent appointments
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </Main>
    </>
  );
}

// Nurse Dashboard Component
function NurseDashboard() {
  const auth = useAuth();
  const user = auth.user;

  // Fetch data
  const { data: appointmentsResponse } = useAppointments();
  const { data: patientsResponse } = usePatients();

  const appointments = appointmentsResponse?.items || [];
  const patients = patientsResponse?.items || [];

  // Calculate nurse-specific statistics
  const todayAppointments = appointments.filter(
    (apt) =>
      new Date(apt.appointmentTime).toDateString() === new Date().toDateString()
  );

  const totalPatients = patients.length;
  const scheduledToday = todayAppointments.filter(
    (apt) => apt.status === "scheduled"
  ).length;
  const completedToday = todayAppointments.filter(
    (apt) => apt.status === "completed"
  ).length;

  // Upcoming appointments (next few hours)
  const upcomingAppointments = appointments.filter((apt) => {
    const aptTime = new Date(apt.appointmentTime);
    const now = new Date();
    const threeHoursFromNow = new Date(now.getTime() + 3 * 60 * 60 * 1000);
    return (
      apt.status === "scheduled" &&
      aptTime >= now &&
      aptTime <= threeHoursFromNow
    );
  });

  const getPatientName = (patientId: string) => {
    const patient = patients.find((p) => p.id === patientId);
    return patient
      ? `${patient.firstName} ${patient.lastName}`
      : "Unknown Patient";
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "completed":
        return "bg-green-100 text-green-800";
      case "scheduled":
        return "bg-blue-100 text-blue-800";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-gray-100 text-gray-800";
    }
  };

  return (
    <>
      <Header>
        <Search />
        <div className="ml-auto flex items-center space-x-4">
          <ThemeSwitch />
          <ProfileDropdown />
        </div>
      </Header>

      <Main>
        <div className="space-y-8">
          {/* Header Section */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Welcome Nurse 
              </h1>
              <p className="text-muted-foreground mt-1">
                Hello, {user?.first_name}! Here's today's patient care overview.
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant="outline" className="px-3 py-1">
                <Heart className="w-4 h-4 mr-2" />
                {scheduledToday} Patients Today
              </Badge>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Today's Patients
                </CardTitle>
                <Users className="h-5 w-5 text-blue-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {todayAppointments.length}
                </div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <CalendarCheck className="h-4 w-4 text-blue-600 mr-1" />
                  <span>Scheduled visits</span>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed</CardTitle>
                <CheckCircle className="h-5 w-5 text-green-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{completedToday}</div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <TrendingUp className="h-4 w-4 text-green-600 mr-1" />
                  <span>Visits completed</span>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Up Next</CardTitle>
                <Clock className="h-5 w-5 text-orange-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">
                  {upcomingAppointments.length}
                </div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <AlertTriangle className="h-4 w-4 text-orange-600 mr-1" />
                  <span>Next 3 hours</span>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Patients
                </CardTitle>
                <FileHeart className="h-5 w-5 text-purple-600" />
              </CardHeader>
              <CardContent>
                <div className="text-3xl font-bold">{totalPatients}</div>
                <div className="flex items-center text-sm text-muted-foreground mt-1">
                  <Heart className="h-4 w-4 text-red-600 mr-1" />
                  <span>In system</span>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Today's Schedule and Patient Care */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Today's Patient Schedule
                </CardTitle>
                <CardDescription>
                  {new Date().toLocaleDateString("en-US", {
                    weekday: "long",
                    month: "long",
                    day: "numeric",
                  })}
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {todayAppointments.length > 0 ? (
                    todayAppointments.slice(0, 6).map((appointment) => (
                      <div
                        key={appointment.id}
                        className="flex items-center justify-between p-3 rounded-lg border"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium text-sm">
                              {getPatientName(appointment.patientId)}
                            </span>
                            <Badge
                              className={`text-xs ${getStatusColor(appointment.status)}`}
                            >
                              {appointment.status}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {new Date(
                              appointment.appointmentTime
                            ).toLocaleTimeString("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}{" "}
                            • {appointment.appointmentType}
                          </div>
                        </div>
                        <Link to={`/patients/${appointment.patientId}`}>
                          <Button variant="ghost" size="sm">
                            <Eye className="h-4 w-4" />
                          </Button>
                        </Link>
                      </div>
                    ))
                  ) : (
                    <div className="text-center py-6">
                      <CalendarCheck className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                      <p className="text-sm text-muted-foreground">
                        No patients scheduled today
                      </p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5" />
                  Patient Care Actions
                </CardTitle>
                <CardDescription>
                  Quick access to patient care tasks
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-3">
                  <Link to="/patients" className="w-full">
                    <Button className="w-full justify-start" variant="outline">
                      <Users className="h-4 w-4 mr-2" />
                      View All Patients
                    </Button>
                  </Link>
                  <Link to="/appointments" className="w-full">
                    <Button className="w-full justify-start" variant="outline">
                      <Calendar className="h-4 w-4 mr-2" />
                      Today's Appointments
                    </Button>
                  </Link>

                </div>
              </CardContent>
            </Card>
          </div>

          {/* Upcoming Patients and Care Notes */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="h-5 w-5" />
                Upcoming Patients
              </CardTitle>
              <CardDescription>
                Patients scheduled for the next few hours
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {upcomingAppointments.length > 0 ? (
                  upcomingAppointments.map((appointment) => (
                    <div
                      key={appointment.id}
                      className="flex items-center justify-between p-4 rounded-lg border"
                    >
                      <div className="space-y-1 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {getPatientName(appointment.patientId)}
                          </span>
                          <Badge
                            className={`text-xs ${getStatusColor(appointment.status)}`}
                          >
                            {appointment.status}
                          </Badge>
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {appointment.appointmentType} •{" "}
                          {new Date(
                            appointment.appointmentTime
                          ).toLocaleString()}
                        </div>
                        {appointment.reason && (
                          <div className="text-sm text-muted-foreground">
                            Reason: {appointment.reason}
                          </div>
                        )}
                      </div>
                      <Link to={`/patients/${appointment.patientId}`}>
                        <Button variant="ghost" size="sm">
                          <Eye className="h-4 w-4" />
                        </Button>
                      </Link>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-6">
                    <Clock className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
                    <p className="text-sm text-muted-foreground">
                      No upcoming patients in the next 3 hours
                    </p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </Main>
    </>
  );
}

// Main Dashboard Component with Role-based Routing
export default function Dashboard() {
  const roleAccess = useRoleAccess();

  // Route to appropriate dashboard based on role
  if (roleAccess.isAdmin) {
    return <AdminDashboard />;
  } else if (roleAccess.isDoctor) {
    return <DoctorDashboard />;
  } else if (roleAccess.isNurse) {
    return <NurseDashboard />;
  }

  // Fallback for unknown roles or unauthenticated users
  return <AdminDashboard />;
}
