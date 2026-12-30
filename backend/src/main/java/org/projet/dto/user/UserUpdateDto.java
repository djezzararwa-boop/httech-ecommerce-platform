package org.projet.dto.user;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class UserUpdateDto {
    private String phone;
    private String address;
    private String city;

}