
package com.codsoft.careerhub.repository;

import com.codsoft.careerhub.entity.OtpVerification;
import org.springframework.data.jpa.repository.JpaRepository;

public interface OtpVerificationRepository
        extends JpaRepository<OtpVerification, String> {
}
