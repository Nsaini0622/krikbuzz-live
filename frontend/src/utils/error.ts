
import axios from 'axios'

export function getErrorMessage(
  error: unknown
): string {
  if (axios.isAxiosError(error)) {
    return (
      error.response?.data?.details?.[0]?.message ||
      error.response?.data?.error ||
      error.message ||
      'Unable to complete the request'
    )
  }

  if (error instanceof Error) {
    return error.message
  }

  return 'Something went wrong. Please try again.'
}
