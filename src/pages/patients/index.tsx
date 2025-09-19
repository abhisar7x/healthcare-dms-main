import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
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
import { Header } from "@/components/layout/header";
import { Main } from "@/components/layout/main";
import { ProfileDropdown } from "@/components/profile-dropdown";
import { Search } from "@/components/search";
import { ThemeSwitch } from "@/components/theme-switch";
import { DeletePatientDialog } from "@/components/delete-confirm-dialog";
import { useAuth } from "@/stores/authStore";
import { useRoleAccess } from "@/components/auth/protected-route";
import { usePatients, useDeletePatient } from "@/lib/api/hooks/usePatients";
import { maskPatientData } from "@/lib/utils/healthcare-utils";
import {
  Users,
  Plus,
  Search as SearchIcon,
  Eye,
  Edit,
  Trash2,
  Loader2,
} from "lucide-react";

export default function PatientsPage() {
  const auth = useAuth();
  const roleAccess = useRoleAccess();
  const [searchTerm, setSearchTerm] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedPatient, setSelectedPatient] = useState<any>(null);

  // Fetch patients data from API
  const { data: apiPatientsResponse, isLoading, error } = usePatients();
  const deletePatientMutation = useDeletePatient();

  // Extract patients array from API response
  const patients = apiPatientsResponse?.items || [];

  const handleDeletePatient = (patient: any) => {
    setSelectedPatient(patient);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = () => {
    if (selectedPatient) {
      deletePatientMutation.mutate(selectedPatient.id);
      setDeleteDialogOpen(false);
      setSelectedPatient(null);
    }
  };

  // Filter and mask patient data based on search and role
  const filteredPatients = useMemo(() => {
    if (!patients || !Array.isArray(patients)) {
      return [];
    }

    const filtered = patients.filter((patient: any) => {
      const searchLower = searchTerm.toLowerCase();
      return (
        patient.firstName?.toLowerCase().includes(searchLower) ||
        patient.lastName?.toLowerCase().includes(searchLower) ||
        patient.patientId?.toLowerCase().includes(searchLower) ||
        patient.diagnosis?.toLowerCase().includes(searchLower) ||
        patient.medication?.toLowerCase().includes(searchLower)
      );
    });

    // Apply data masking based on user role
    return filtered.map((patient: any) =>
      maskPatientData(patient, auth.user?.role || "nurse")
    );
  }, [patients, searchTerm, auth.user?.role]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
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
              <h2 className="text-2xl font-bold tracking-tight">Patients</h2>
              <p className="text-muted-foreground">
                Manage patient records and information
              </p>
            </div>
            {roleAccess.canManagePatients && (
              <Link to="/patients/add">
                <Button>
                  <Plus className="h-4 w-4" />
                  Add Patient
                </Button>
              </Link>
            )}
          </div>

          <Card>
            <CardHeader className="mt-4">
              <div className="relative">
                <SearchIcon className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search patients by name, ID, diagnosis, or medication..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-8"
                />
              </div>
            </CardHeader>

            <CardHeader>
              <CardTitle>Patient Records</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Patient ID</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Age</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Insurance</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        <div className="flex items-center justify-center gap-2">
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Loading patients...
                        </div>
                      </TableCell>
                    </TableRow>
                  ) : error ? (
                    <TableRow>
                      <TableCell
                        colSpan={8}
                        className="text-center py-8 text-destructive"
                      >
                        Failed to load patients. Using offline data.
                      </TableCell>
                    </TableRow>
                  ) : filteredPatients.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={8} className="text-center py-8">
                        {searchTerm
                          ? "No patients found matching your search."
                          : "No patients found."}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredPatients.map((patient) => (
                      <TableRow key={patient.id}>
                        <TableCell className="font-medium">
                          {patient.patientId}
                        </TableCell>
                        <TableCell>
                          <div>
                            <div className="font-medium">
                              {patient.firstName} {patient.lastName}
                            </div>
                            <div className="text-sm text-muted-foreground">
                              {patient.email}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          {calculateAge(patient.dateOfBirth)} years
                          <div className="text-xs text-muted-foreground">
                            {formatDate(patient.dateOfBirth)}
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <div>{patient.phone}</div>
                          </div>
                        </TableCell>
                        <TableCell className="max-w-[150px]">
                          <div className="truncate text-sm">
                            {patient.insuranceInfo}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Link to={`/patients/${patient.id}`}>
                              <Button variant="outline" size="sm">
                                <Eye className="h-4 w-4" />
                              </Button>
                            </Link>
                            {roleAccess.canManagePatients && (
                              <>
                                <Link to={`/patients/${patient.id}/edit`}>
                                  <Button variant="outline" size="sm">
                                    <Edit className="h-4 w-4" />
                                  </Button>
                                </Link>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleDeletePatient(patient)}
                                  disabled={deletePatientMutation.isPending}
                                  className="text-destructive hover:text-destructive"
                                >
                                  {deletePatientMutation.isPending ? (
                                    <Loader2 className="h-4 w-4 animate-spin" />
                                  ) : (
                                    <Trash2 className="h-4 w-4" />
                                  )}
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </div>
      </Main>

      {/* Delete Confirmation Dialog */}
      <DeletePatientDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={confirmDelete}
        patient={selectedPatient}
        isLoading={deletePatientMutation.isPending}
      />
    </>
  );
}
