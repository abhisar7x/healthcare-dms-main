import { useState, useMemo, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { Header } from "@/components/layout/header";
import { Main } from "@/components/layout/main";
import { ProfileDropdown } from "@/components/profile-dropdown";
import { Search } from "@/components/search";
import { ThemeSwitch } from "@/components/theme-switch";
import { AppointmentDetailsDialog } from "@/components/appointment-details-dialog";
import { useRoleAccess } from "@/components/auth/protected-route";
import {
  useAppointments,
  usePatients,
  useUsers,
  useDeleteAppointment,
} from "@/hooks/use-api";
import {
  Calendar,
  Plus,
  Search as SearchIcon,
  Eye,
  Edit,
  Clock,
  User,
  Stethoscope,
  Loader2,
  Trash2,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";
import type {
  Appointment,
  AppointmentFrontend,
  Patient,
  User as UserType,
} from "@/lib/api/types";

export default function AppointmentsPage() {
  const navigate = useNavigate();
  const roleAccess = useRoleAccess();
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedAppointment, setSelectedAppointment] =
    useState<Appointment | null>(null);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [appointmentToDelete, setAppointmentToDelete] = useState<string | null>(
    null
  );

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10); // You can make this configurable

  // Fetch appointments, patients, and users data from API
  const {
    data: appointmentsResponse,
    isLoading: appointmentsLoading,
    error: appointmentsError,
  } = useAppointments();
  const { data: patientsResponse, isLoading: patientsLoading } = usePatients();
  const { data: usersResponse, isLoading: usersLoading } = useUsers({
    role: "doctor",
  });
  const deleteAppointmentMutation = useDeleteAppointment();

  const appointments = appointmentsResponse?.items || [];
  const patients = patientsResponse?.items || [];
  const doctors = usersResponse?.items || [];

  // Helper functions to get patient and doctor information
  const getPatient = (patientId: string) => {
    return patients.find((p) => p.id === patientId) || null;
  };

  const getDoctor = (doctorId: string) => {
    return doctors.find((d) => d.id === doctorId) || null;
  };

  const getPatientName = (patientId: string) => {
    const patient = getPatient(patientId);
    return patient
      ? `${patient.firstName} ${patient.lastName}`
      : "Unknown Patient";
  };

  const getPatientEmail = (patientId: string) => {
    const patient = getPatient(patientId);
    return patient?.email || "No email";
  };

  const getDoctorName = (doctorId: string) => {
    const doctor = getDoctor(doctorId);
    return doctor
      ? `${doctor.first_name} ${doctor.last_name}`
      : "Unknown Doctor";
  };

  const getDoctorEmail = (doctorId: string) => {
    const doctor = getDoctor(doctorId);
    return doctor?.email || "No email";
  };

  // Filter appointments based on search and status
  const filteredAppointments = useMemo(() => {
    return appointments.filter((appointment) => {
      const searchLower = searchTerm.toLowerCase();
      const patientName = getPatientName(appointment.patientId).toLowerCase();
      const doctorName = getDoctorName(appointment.doctorId).toLowerCase();

      const matchesSearch =
        appointment.appointmentId.toLowerCase().includes(searchLower) ||
        patientName.includes(searchLower) ||
        doctorName.includes(searchLower) ||
        appointment.appointmentType.toLowerCase().includes(searchLower) ||
        (appointment.reason &&
          appointment.reason.toLowerCase().includes(searchLower));

      const matchesStatus =
        statusFilter === "all" || appointment.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [appointments, searchTerm, statusFilter, patients, doctors]);

  // Pagination calculations
  const totalItems = filteredAppointments.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedAppointments = filteredAppointments.slice(
    startIndex,
    endIndex
  );

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter]);

  const formatDateTime = (dateTimeString: string) => {
    const date = new Date(dateTimeString);
    return {
      date: format(date, "MMM d, yyyy"),
      time: format(date, "h:mm a"),
    };
  };

  // Event handlers
  const handleViewDetails = (appointment: AppointmentFrontend) => {
    // Convert frontend format back to API format for the dialog
    const apiAppointment: Appointment = {
      id: appointment.id,
      appointment_id: appointment.appointmentId,
      patient_id: appointment.patientId,
      doctor_id: appointment.doctorId,
      appointment_time: appointment.appointmentTime,
      appointment_type: appointment.appointmentType,
      status: appointment.status,
      reason: appointment.reason,
      notes: appointment.notes,
      created_at: appointment.createdAt,
      updated_at: appointment.updatedAt,
    };
    setSelectedAppointment(apiAppointment);
    setShowDetailsDialog(true);
  };

  const handleEdit = (appointmentId: string) => {
    navigate(`/appointments/${appointmentId}/edit`);
  };

  const handleDeleteClick = (appointmentId: string) => {
    setAppointmentToDelete(appointmentId);
    setShowDeleteDialog(true);
  };

  const handleDeleteConfirm = async () => {
    if (appointmentToDelete) {
      try {
        await deleteAppointmentMutation.mutateAsync(appointmentToDelete);
        toast.success("Appointment deleted successfully");
      } catch (error) {
        toast.error("Failed to delete appointment");
      } finally {
        setShowDeleteDialog(false);
        setAppointmentToDelete(null);
      }
    }
  };

  // Pagination handlers
  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const generatePageNumbers = () => {
    const pages = [];
    const maxVisiblePages = 5;
    const halfVisible = Math.floor(maxVisiblePages / 2);

    let startPage = Math.max(1, currentPage - halfVisible);
    let endPage = Math.min(totalPages, currentPage + halfVisible);

    // Adjust if we're near the beginning or end
    if (endPage - startPage + 1 < maxVisiblePages) {
      if (startPage === 1) {
        endPage = Math.min(totalPages, startPage + maxVisiblePages - 1);
      } else if (endPage === totalPages) {
        startPage = Math.max(1, endPage - maxVisiblePages + 1);
      }
    }

    for (let i = startPage; i <= endPage; i++) {
      pages.push(i);
    }

    return pages;
  };

  const getStatusBadgeVariant = (status: string) => {
    switch (status) {
      case "scheduled":
        return "default";
      case "completed":
        return "default";
      case "cancelled":
        return "secondary";
      case "no-show":
        return "destructive";
      default:
        return "secondary";
    }
  };

  const getTypeBadgeVariant = (type: string) => {
    switch (type) {
      case "emergency":
        return "destructive";
      case "consultation":
        return "default";
      case "follow-up":
        return "secondary";
      case "routine":
        return "outline";
      default:
        return "secondary";
    }
  };

  // Count appointments by status
  const appointmentCounts = {
    total: filteredAppointments.length,
    scheduled: filteredAppointments.filter((a) => a.status === "scheduled")
      .length,
    completed: filteredAppointments.filter((a) => a.status === "completed")
      .length,
    cancelled: filteredAppointments.filter((a) => a.status === "cancelled")
      .length,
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
        <div className="space-y-6">
          {/* Header */}
          <div className="mb-2 flex flex-wrap items-center justify-between space-y-2">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">
                Appointments
              </h2>
              <p className="text-muted-foreground">
                Manage patient appointments and scheduling
              </p>
            </div>
            {roleAccess.canManageAppointments && (
              <Link to="/appointments/add">
                <Button>
                  <Plus className="h-4 w-4" />
                  Create
                </Button>
              </Link>
            )}
          </div>

          {/* Statistics */}
          <div className="grid gap-4 md:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  Total Appointments
                </CardTitle>
                <Calendar className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {appointmentCounts.total}
                </div>
                <p className="text-xs text-muted-foreground">
                  {searchTerm || statusFilter !== "all"
                    ? "matching filters"
                    : "all appointments"}
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Scheduled</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {appointmentCounts.scheduled}
                </div>
                <p className="text-xs text-muted-foreground">
                  upcoming appointments
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Completed</CardTitle>
                <User className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {appointmentCounts.completed}
                </div>
                <p className="text-xs text-muted-foreground">
                  finished appointments
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Cancelled</CardTitle>
                <Stethoscope className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {appointmentCounts.cancelled}
                </div>
                <p className="text-xs text-muted-foreground">
                  Cancelled Appointments
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Search and Filters */}
          <Card>
            <CardHeader className="mt-4">
              <div className="flex flex-col md:flex-row gap-4">
                <div className="relative flex-1">
                  <SearchIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search appointments by ID, patient, doctor, or type..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="pl-8"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-full md:w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Status</SelectItem>
                    <SelectItem value="scheduled">Scheduled</SelectItem>
                    <SelectItem value="completed">Completed</SelectItem>
                    <SelectItem value="cancelled">Cancelled</SelectItem>
                    <SelectItem value="no-show">No Show</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>

            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Appointment ID</TableHead>
                    <TableHead>Patient</TableHead>
                    <TableHead>Doctor</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {appointmentsLoading || patientsLoading || usersLoading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Loading appointments...
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : appointmentsError ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="text-center py-8 text-destructive"
                      >
                        Failed to load appointments. Please try again.
                      </TableCell>
                    </TableRow>
                  ) : paginatedAppointments.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        {searchTerm || statusFilter !== "all"
                          ? "No appointments found matching your criteria."
                          : "No appointments found."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    paginatedAppointments.map((appointment) => {
                      const { date, time } = formatDateTime(
                        appointment.appointmentTime
                      );
                      return (
                        <TableRow key={appointment.id}>
                          <TableCell className="font-medium">
                            {appointment.appointmentId}
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {getPatientName(appointment.patientId)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {getPatientEmail(appointment.patientId)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">
                              {getDoctorName(appointment.doctorId)}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {getDoctorEmail(appointment.doctorId)}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="font-medium">{date}</div>
                            <div className="text-sm text-muted-foreground">
                              {time}
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={getTypeBadgeVariant(
                                appointment.appointmentType
                              )}
                            >
                              {appointment.appointmentType}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant={getStatusBadgeVariant(
                                appointment.status
                              )}
                            >
                              {appointment.status}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex justify-end gap-1">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={() => handleViewDetails(appointment)}
                                title="View Details"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                              {roleAccess.canManageAppointments && (
                                <>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() => handleEdit(appointment.id)}
                                    title="Edit Appointment"
                                  >
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={() =>
                                      handleDeleteClick(appointment.id)
                                    }
                                    title="Delete Appointment"
                                    className="text-destructive hover:text-destructive"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <span>
                  Showing {startIndex + 1} to {Math.min(endIndex, totalItems)}{" "}
                  of {totalItems} appointments
                </span>
              </div>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (currentPage > 1) handlePageChange(currentPage - 1);
                      }}
                      className={
                        currentPage <= 1 ? "pointer-events-none opacity-50" : ""
                      }
                    />
                  </PaginationItem>

                  {generatePageNumbers().map((pageNumber, index, array) => (
                    <PaginationItem key={pageNumber}>
                      {index > 0 && array[index - 1] < pageNumber - 1 && (
                        <PaginationEllipsis />
                      )}
                      <PaginationLink
                        href="#"
                        onClick={(e) => {
                          e.preventDefault();
                          handlePageChange(pageNumber);
                        }}
                        isActive={currentPage === pageNumber}
                      >
                        {pageNumber}
                      </PaginationLink>
                    </PaginationItem>
                  ))}

                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => {
                        e.preventDefault();
                        if (currentPage < totalPages)
                          handlePageChange(currentPage + 1);
                      }}
                      className={
                        currentPage >= totalPages
                          ? "pointer-events-none opacity-50"
                          : ""
                      }
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </div>

        {/* Appointment Details Dialog */}
        <AppointmentDetailsDialog
          open={showDetailsDialog}
          onOpenChange={setShowDetailsDialog}
          appointment={selectedAppointment}
          patient={
            selectedAppointment
              ? (() => {
                  const frontendPatient = getPatient(
                    selectedAppointment.patient_id
                  );
                  return frontendPatient
                    ? {
                        id: frontendPatient.id,
                        patient_id: frontendPatient.patientId,
                        first_name: frontendPatient.firstName,
                        last_name: frontendPatient.lastName,
                        date_of_birth: frontendPatient.dateOfBirth,
                        email: frontendPatient.email,
                        phone: frontendPatient.phone,
                        address: frontendPatient.address,
                        diagnosis: frontendPatient.diagnosis,
                        medication: frontendPatient.medication,
                        insurance_info: frontendPatient.insuranceInfo,
                        emergency_contact_name:
                          frontendPatient.emergencyContact.name,
                        emergency_contact_phone:
                          frontendPatient.emergencyContact.phone,
                        emergency_contact_relationship:
                          frontendPatient.emergencyContact.relationship,
                        created_at: frontendPatient.createdAt,
                        updated_at: frontendPatient.updatedAt,
                      }
                    : null;
                })()
              : null
          }
          doctor={
            selectedAppointment
              ? getDoctor(selectedAppointment.doctor_id)
              : null
          }
          onEdit={handleEdit}
          onDelete={handleDeleteClick}
          canEdit={roleAccess.canManageAppointments}
        />

        {/* Delete Confirmation Dialog */}
        <AlertDialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete Appointment</AlertDialogTitle>
              <AlertDialogDescription>
                Are you sure you want to delete this appointment? This action
                cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                onClick={handleDeleteConfirm}
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </Main>
    </>
  );
}
