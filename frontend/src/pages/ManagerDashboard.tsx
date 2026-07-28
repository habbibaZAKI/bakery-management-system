import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ShiftSchedule } from "@/pages/manager/ShiftSchedule"
import { EmployeeManagement } from "@/pages/manager/EmployeeManagement"

export function ManagerDashboard() {
  return (
    <Tabs defaultValue="schedule">
      <TabsList>
        <TabsTrigger value="schedule">Schedule</TabsTrigger>
        <TabsTrigger value="employees">Employees</TabsTrigger>
      </TabsList>
      <TabsContent value="schedule">
        <ShiftSchedule />
      </TabsContent>
      <TabsContent value="employees">
        <EmployeeManagement />
      </TabsContent>
    </Tabs>
  )
}
