import { useParams, useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Header } from "@/components/layout/header";
import { Main } from "@/components/layout/main";
import { ProfileDropdown } from "@/components/profile-dropdown";
import { Search } from "@/components/search";
import { ThemeSwitch } from "@/components/theme-switch";
import { useAuth } from "@/stores/authStore";
import { useRoleAccess } from "@/components/auth/protected-route";
import { usePatient } from "@/lib/api/hooks/usePatients";
import {
  maskPatientData,
  createAuditLog,
  logAuditEntry,
} from "@/lib/utils/healthcare-utils";
import {
  User,
  ArrowLeft,
  Edit,
  Phone,
  Mail,
  MapPin,
  Calendar,
  Shield,
  Heart,
  Pill,
  Users,
  Clock,
} from "lucide-react";
import { useEffect } from "react";

export default function PatientDetailPage() {
  const { patientId } = useParams<{ patientId: string }>();
  const navigate = useNavigate();
  const auth = useAuth();
  const roleAccess = useRoleAccess();

  // Fetch patient data from API
  const { data: patient, isLoading, error } = usePatient(patientId as string);

  // Apply data masking
  const maskedPatient = patient
    ? maskPatientData(patient, auth.user?.role || "nurse")
    : null;

  useEffect(() => {
    // Log patient view action
    if (auth.user && patient) {
      const auditLog = createAuditLog(
        auth.user.id,
        auth.user.email,
        "VIEW",
        "patient",
        `Viewed patient record: ${patient.firstName} ${patient.lastName} (${patient.patientId})`,
        patient.id
      );
      logAuditEntry(auditLog);
    }
  }, [auth.user, patient]);

  const handleBack = () => {
    navigate("/patients");
  };

  const handleEdit = () => {
    navigate(`/patients/${patientId}/edit`);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const calculateAge = (dateOfBirth: string) => {
    const today = new Date();
    const birthDate = new Date(dateOfBirth);
    let age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (
      monthDiff < 0 ||
      (monthDiff === 0 && today.getDate() < birthDate.getDate())
    ) {
      age--;
    }

    return age;
  };

  if (isLoading) {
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
          <div className="flex flex-col items-center justify-center py-12">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mb-4"></div>
            <p className="text-muted-foreground">Loading patient details...</p>
          </div>
        </Main>
      </>
    );
  }

  if (error) {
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
          <div className="flex flex-col items-center justify-center py-12">
            <h1 className="text-2xl font-bold mb-4 text-destructive">
              Error Loading Patient
            </h1>
            <p className="text-muted-foreground mb-6">
              Failed to load patient details. Please try again.
            </p>
            <Button onClick={handleBack}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Patients
            </Button>
          </div>
        </Main>
      </>
    );
  }

  if (!maskedPatient) {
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
          <div className="flex flex-col items-center justify-center py-12">
            <h1 className="text-2xl font-bold mb-4">Patient Not Found</h1>
            <p className="text-muted-foreground mb-6">
              The requested patient record could not be found.
            </p>
            <Button onClick={handleBack}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Patients
            </Button>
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
                Details of {maskedPatient.firstName} {maskedPatient.lastName}
              </h2>
              <p className="text-muted-foreground">
                Patient ID: {maskedPatient.patientId} • Age:{" "}
                {calculateAge(maskedPatient.dateOfBirth)} years
              </p>
            </div>
            <div className="flex items-center space-x-3 mt-2"> 
              <Button variant="outline" onClick={handleBack}>
                <ArrowLeft className="h-4 w-4" />
                Back to Patients
              </Button>
              {roleAccess.canManagePatients && (
                <Button onClick={handleEdit}>
                  <Edit className="h-4 w-4" />
                  Edit Patient
                </Button>
              )}
            </div>
          </div>

          <div className="grid gap-6 md:grid-cols-2 mt-4">
            {/* Personal Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <User className="h-5 w-5" />
                  Personal Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center gap-3">
                  <Calendar className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Date of Birth
                    </p>
                    <p className="font-medium">
                      {formatDate(maskedPatient.dateOfBirth)}
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="flex items-center gap-3">
                  <Mail className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Email</p>
                    <p className="font-medium">{maskedPatient.email}</p>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <Phone className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-sm text-muted-foreground">Phone</p>
                    <p className="font-medium">{maskedPatient.phone}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <MapPin className="h-4 w-4 text-muted-foreground mt-1" />
                  <div>
                    <p className="text-sm text-muted-foreground">Address</p>
                    <p className="font-medium">{maskedPatient.address}</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Medical Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Heart className="h-5 w-5" />
                  Medical Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-start gap-3">
                  <Heart className="h-4 w-4 text-muted-foreground mt-1" />
                  <div>
                    <p className="text-sm text-muted-foreground">Diagnosis</p>
                    <Badge variant="secondary" className="mt-1">
                      {maskedPatient.diagnosis}
                    </Badge>
                  </div>
                </div>

                <Separator />

                <div className="flex items-start gap-3">
                  <Pill className="h-4 w-4 text-muted-foreground mt-1" />
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Current Medication
                    </p>
                    <p className="font-medium mt-1">
                      {maskedPatient.medication}
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="flex items-start gap-3">
                  <Shield className="h-4 w-4 text-muted-foreground mt-1" />
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Insurance Information
                    </p>
                    <p className="font-medium mt-1">
                      {maskedPatient.insuranceInfo}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Emergency Contact */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-5 w-5" />
                  Emergency Contact
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Contact Name</p>
                  <p className="font-medium">
                    {maskedPatient.emergencyContact.name}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">Relationship</p>
                  <p className="font-medium">
                    {maskedPatient.emergencyContact.relationship}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">Phone Number</p>
                  <p className="font-medium">
                    {maskedPatient.emergencyContact.phone}
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Record Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="h-5 w-5" />
                  Record Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground">Created</p>
                  <p className="font-medium">
                    {formatDate(maskedPatient.createdAt)}
                  </p>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground">Last Updated</p>
                  <p className="font-medium">
                    {formatDate(maskedPatient.updatedAt)}
                  </p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </Main>
    </>
  );
}
