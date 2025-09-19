import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Header } from "@/components/layout/header";
import { Main } from "@/components/layout/main";
import { ProfileDropdown } from "@/components/profile-dropdown";
import { Search } from "@/components/search";
import { ThemeSwitch } from "@/components/theme-switch";
import { DatePicker } from "@/components/date-picker";
import { useRoleAccess } from "@/components/auth/protected-route";
import { usePatients, useUsers, useAppointment } from "@/hooks/use-api";
import { useUpdateAppointment } from "@/lib/api/hooks/useAppointments";
import { useAuth } from "@/stores/authStore";
import { ArrowLeft, Calendar, Loader2 } from "lucide-react";
import { format, isValid } from "date-fns";
import { toast } from "sonner";

const appointmentSchema = z.object({
  patientId: z.string().min(1, "Please select a patient"),
  doctorId: z.string().optional(), // Make optional since doctors won't change themselves
  date: z.string().min(1, "Please select a date"),
  time: z.string().min(1, "Please select a time"),
  type: z.enum(["consultation", "follow-up", "procedure", "emergency"]),
  status: z.enum(["scheduled", "completed", "cancelled", "no-show"]),
  reason: z.string().min(5, "Please provide a reason for the appointment"),
  notes: z.string().optional(),
});

type AppointmentFormData = z.infer<typeof appointmentSchema>;

const appointmentTypes = [
  { value: "consultation", label: "Consultation" },
  { value: "follow-up", label: "Follow-up" },
  { value: "procedure", label: "Procedure" },
  { value: "emergency", label: "Emergency" },
];

const appointmentStatuses = [
  { value: "scheduled", label: "Scheduled" },
  { value: "completed", label: "Completed" },
  { value: "cancelled", label: "Cancelled" },
  { value: "no-show", label: "No Show" },
];

const timeSlots = [
  { value: "09:00", label: "9:00 AM" },
  { value: "10:00", label: "10:00 AM" },
  { value: "11:00", label: "11:00 AM" },
  { value: "12:00", label: "12:00 PM" },
  { value: "14:00", label: "2:00 PM" },
  { value: "15:00", label: "3:00 PM" },
  { value: "16:00", label: "4:00 PM" },
  { value: "17:00", label: "5:00 PM" },
  { value: "18:00", label: "6:00 PM" },
  { value: "19:00", label: "7:00 PM" },
];

export default function EditAppointment() {
  const { appointmentId } = useParams<{ appointmentId: string }>();
  const navigate = useNavigate();
  const auth = useAuth();
  const roleAccess = useRoleAccess();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [selectedDate, setSelectedDate] = useState<Date | undefined>();

  // Check permissions
  if (!roleAccess.canManageAppointments) {
    navigate("/403");
    return null;
  }

  // Fetch data
  const { data: appointmentData, isLoading: appointmentLoading, error: appointmentError } = useAppointment(appointmentId!);
  const { data: patientsData, isLoading: patientsLoading } = usePatients();
  const { data: usersData, isLoading: usersLoading } = useUsers({
    role: "doctor",
  });
  const updateAppointmentMutation = useUpdateAppointment();

  const form = useForm<AppointmentFormData>({
    resolver: zodResolver(appointmentSchema),
    defaultValues: {
      patientId: "",
      doctorId: roleAccess.isAdmin ? "" : undefined,
      date: "",
      time: "",
      type: "consultation",
      status: "scheduled",
      reason: "",
      notes: "",
    },
  });

  // Update form when appointment data is loaded
  useEffect(() => {
    if (appointmentData && appointmentData.appointmentTime) {
      try {
        const appointmentDate = new Date(appointmentData.appointmentTime);
        
        // Check if the date is valid using date-fns isValid
        if (!isValid(appointmentDate)) {
          console.error("Invalid appointment date:", appointmentData.appointmentTime);
          return;
        }
        
        const dateString = format(appointmentDate, "yyyy-MM-dd");
        const timeString = format(appointmentDate, "HH:mm");
        
        setSelectedDate(appointmentDate);
        
        form.reset({
          patientId: appointmentData.patientId || "",
          doctorId: roleAccess.isAdmin ? (appointmentData.doctorId || "") : undefined,
          date: dateString,
          time: timeString,
          type: appointmentData.appointmentType || "consultation",
          status: appointmentData.status || "scheduled",
          reason: appointmentData.reason || "",
          notes: appointmentData.notes || "",
        });
        
        // Force update the form values to ensure Select components show the correct values
        setTimeout(() => {
          form.setValue("patientId", appointmentData.patientId || "");
          if (roleAccess.isAdmin) {
            form.setValue("doctorId", appointmentData.doctorId || "");
          }
          form.setValue("type", appointmentData.appointmentType || "consultation");
          form.setValue("status", appointmentData.status || "scheduled");
        }, 100);
      } catch (error) {
        console.error("Error parsing appointment date:", error);
      }
    }
  }, [appointmentData, form, roleAccess]);

  const onSubmit = async (data: AppointmentFormData) => {
    if (!appointmentId) return;
    
    setIsSubmitting(true);

    try {
      console.log("Updating appointment data:", data);
      
      // Determine doctor ID: for doctors use their own ID, for admins use selected ID
      const doctorId = roleAccess.isDoctor ? auth.user?.id : data.doctorId;
      
      if (!doctorId) {
        if (roleAccess.isAdmin) {
          toast.error("Please select a doctor");
          form.setError("doctorId", { message: "Please select a doctor" });
        } else {
          toast.error("Unable to determine doctor ID");
        }
        return;
      }
      
      // Combine date and time into a proper datetime string without timezone
      // The backend expects timezone-naive datetime
      const appointmentDateTime = `${data.date} ${data.time}:00`;
      
      await updateAppointmentMutation.mutateAsync({
        appointmentId: appointmentId,
        data: {
          patientId: data.patientId,
          doctorId: doctorId,
          appointmentTime: appointmentDateTime,
          appointmentType: data.type,
          status: data.status,
          reason: data.reason,
          notes: data.notes || "",
        },
      });

      toast.success("Appointment updated successfully!");
      navigate("/appointments");
    } catch (error: any) {
      console.error("Error updating appointment:", error);
      toast.error(
        error?.response?.data?.message || "Failed to update appointment"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDateChange = (date: Date | undefined) => {
    setSelectedDate(date);
    if (date) {
      const formattedDate = format(date, "yyyy-MM-dd");
      form.setValue("date", formattedDate);
    }
  };

  const patients = patientsData?.items || [];
  const doctors = usersData?.items || [];

  // Loading state
  if (appointmentLoading || patientsLoading || usersLoading) {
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
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
              <p className="text-muted-foreground">Loading appointment...</p>
            </div>
          </div>
        </Main>
      </>
    );
  }

  // Error state
  if (appointmentError || !appointmentData) {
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
          <div className="flex items-center justify-center h-64">
            <div className="text-center">
              <p className="text-destructive mb-4">Failed to load appointment</p>
              <Button onClick={() => navigate("/appointments")} variant="outline">
                <ArrowLeft className="h-4 w-4 mr-2" />
                Go Back
              </Button>
            </div>
          </div>
        </Main>
      </>
    );
  }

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
                Edit Appointment
              </h2>
              <p className="text-muted-foreground">
                Update patient appointment details
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => navigate("/appointments")}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </div>

          <Card className="">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                Appointment Details
              </CardTitle>
              <CardDescription>
                Update the appointment information below
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form
                  onSubmit={form.handleSubmit(onSubmit)}
                  className="w-full space-y-6"
                >
                  {/* Patient and Doctor Selection */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="patientId"
                      render={({ field }) => (
                        <FormItem className="w-full mb-2">
                          <FormLabel className="flex items-center gap-2">
                            Patient
                          </FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                            disabled={patientsLoading}
                          >
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue
                                  placeholder={
                                    patientsLoading
                                      ? "Loading patients..."
                                      : "Select a patient"
                                  }
                                />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="w-full">
                              {patients.map((patient) => (
                                <SelectItem
                                  key={patient.id}
                                  value={patient.id}
                                  className="w-full"
                                >
                                  {patient.firstName} {patient.lastName} -{" "}
                                  {patient.email}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Doctor selection - only for admins */}
                    {roleAccess.isAdmin && (
                      <FormField
                        control={form.control}
                        name="doctorId"
                        render={({ field }) => (
                          <FormItem className="w-full">
                            <FormLabel className="flex items-center gap-2">
                              Doctor
                            </FormLabel>
                            <Select
                              onValueChange={field.onChange}
                              value={field.value}
                              disabled={usersLoading}
                            >
                              <FormControl>
                                <SelectTrigger className="w-full">
                                  <SelectValue
                                    placeholder={
                                      usersLoading
                                        ? "Loading doctors..."
                                        : "Select a doctor"
                                    }
                                  />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent className="w-full">
                                {doctors.map((doctor) => (
                                  <SelectItem
                                    key={doctor.id}
                                    value={doctor.id}
                                    className="w-full"
                                  >
                                    {doctor.first_name} {doctor.last_name} -{" "}
                                    {doctor.email}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    )}

                    {/* Doctor info display for doctors (non-editable) */}
                    {roleAccess.isDoctor && auth.user && (
                      <div className="w-full p-3 bg-muted/50 rounded-md border">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="font-medium">Doctor:</span>
                          <span>
                            {auth.user.first_name} {auth.user.last_name} - {auth.user.email}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Date, Time, Type, and Status */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <FormField
                      control={form.control}
                      name="date"
                      render={() => (
                        <FormItem className="w-full mb-2">
                          <FormLabel>Date</FormLabel>
                          <FormControl>
                            <DatePicker
                              selected={selectedDate}
                              onSelect={handleDateChange}
                              placeholder="Select appointment date"
                              disablePast={false}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="time"
                      render={({ field }) => (
                        <FormItem className="w-full mb-2">
                          <FormLabel className="flex items-center gap-2">
                            Time
                          </FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select time" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="w-full">
                              {timeSlots.map((slot) => (
                                <SelectItem
                                  key={slot.value}
                                  value={slot.value}
                                  className="w-full"
                                >
                                  {slot.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="type"
                      render={({ field }) => (
                        <FormItem className="w-full">
                          <FormLabel>Appointment Type</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select appointment type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="w-full">
                              {appointmentTypes.map((type) => (
                                <SelectItem
                                  key={type.value}
                                  value={type.value}
                                  className="w-full"
                                >
                                  {type.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="status"
                      render={({ field }) => (
                        <FormItem className="w-full">
                          <FormLabel>Status</FormLabel>
                          <Select
                            onValueChange={field.onChange}
                            value={field.value}
                          >
                            <FormControl>
                              <SelectTrigger className="w-full">
                                <SelectValue placeholder="Select status" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent className="w-full">
                              {appointmentStatuses.map((status) => (
                                <SelectItem
                                  key={status.value}
                                  value={status.value}
                                  className="w-full"
                                >
                                  {status.label}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Reason */}
                  <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="reason"
                      render={({ field }) => (
                        <FormItem className="w-full">
                          <FormLabel>Reason for Appointment</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Enter the reason for the appointment here..."
                              className="min-h-[80px] w-full"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    {/* Notes - Full Width */}
                    <FormField
                      control={form.control}
                      name="notes"
                      render={({ field }) => (
                        <FormItem className="w-full">
                          <FormLabel>Additional Notes (Optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Any additional notes or special instructions..."
                              className="min-h-[80px] w-full"
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  {/* Submit Buttons */}
                  <div className="flex flex-col gap-3 sm:flex-row sm:justify-end sm:space-y-0">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => navigate("/appointments")}
                      disabled={isSubmitting || updateAppointmentMutation.isPending}
                      className="w-full sm:w-auto"
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={
                        isSubmitting || updateAppointmentMutation.isPending
                      }
                      className="w-full sm:w-auto"
                    >
                      {isSubmitting || updateAppointmentMutation.isPending
                        ? "Updating..."
                        : "Update Appointment"}
                    </Button>
                  </div>
                </form>
              </Form>
            </CardContent>
          </Card>
        </div>
      </Main>
    </>
  );
}